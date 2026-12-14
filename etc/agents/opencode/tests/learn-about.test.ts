import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import {
  formatErrorReceipt,
  resolveContextBin,
  runContextBrief,
  setup,
  type BriefResponse,
  type BriefRunner,
  type PluginContext,
  type SessionContextEvent
} from "../plugins/learn-about.ts";

const temporaryDirs: string[] = [];

function temporary(prefix: string): string {
  const dir = mkdtempSync(join(tmpdir(), prefix));
  temporaryDirs.push(dir);
  return dir;
}

after(() => {
  for (const dir of temporaryDirs) {
    rmSync(dir, { recursive: true, force: true });
  }
});

async function makeHarness(
  runner: BriefRunner,
  cwd = "/tmp/workspace",
  persistDir: string | null = null
) {
  const commands = new Map<
    string,
    {
      execute(input: {
        sessionID: string;
        prompt: { text?: string };
      }): Promise<void>;
    }
  >();
  const contextHooks: ((event: SessionContextEvent) => Promise<void> | void)[] =
    [];
  const synthetic: { sessionID: string; text: string }[] = [];

  const ctx: PluginContext = {
    session: {
      get: async () => ({ location: { directory: cwd } }),
      synthetic: async (input) => {
        synthetic.push(input);
      },
      hook: async (_name, callback) => {
        contextHooks.push(callback);
      }
    },
    command: {
      transform: async (callback) => {
        callback({
          add: (cmd) => {
            commands.set(cmd.name, cmd);
          }
        });
      }
    }
  };

  const cleanup = await setup(ctx, runner, persistDir);

  async function runCmd(text: string, sessionID = "s1") {
    const cmd = commands.get("learn-about");
    assert.ok(cmd, "learn-about command should be registered");
    await cmd.execute({ sessionID, prompt: { text } });
  }

  async function emitContext(sessionID = "s1", hasTools = true) {
    const event: SessionContextEvent = {
      sessionID,
      system: [],
      tools: hasTools ? { shell: {} } : {}
    };
    for (const hook of contextHooks) await hook(event);
    return event;
  }

  return { runCmd, emitContext, synthetic, cleanup };
}

test("loads briefing into session context and emits synthetic receipt", async () => {
  const seen: { request: string; cwd?: string }[] = [];
  const h = await makeHarness(async (request, cwd): Promise<BriefResponse> => {
    seen.push({ request, cwd });
    return {
      status: "ok",
      target: "gemini-api",
      receipt_markdown: "**Loaded `gemini-api`** — distilled",
      system_context: "Loaded authoritative reference context for `gemini-api`."
    };
  }, "/repo/work");

  await h.runCmd("gemini-api, system instructions", "sess-a");
  assert.deepEqual(seen, [
    { request: "gemini-api, system instructions", cwd: "/repo/work" }
  ]);
  assert.deepEqual(h.synthetic, [
    { sessionID: "sess-a", text: "**Loaded `gemini-api`** — distilled" }
  ]);

  const primary = await h.emitContext("sess-a", true);
  assert.equal(primary.system.length, 1);
  assert.match(primary.system[0].text, /gemini-api/);

  const aux = await h.emitContext("sess-a", false);
  assert.deepEqual(aux.system, []);

  const other = await h.emitContext("sess-b", true);
  assert.deepEqual(other.system, []);
  h.cleanup();
});

test("reloading the same topic updates in place while distinct topics accumulate", async () => {
  let count = 0;
  const h = await makeHarness(async (request): Promise<BriefResponse> => {
    count++;
    const target = request.split(" ")[0];
    return {
      status: "ok",
      target,
      receipt_markdown: `receipt-${count}`,
      system_context: `body-${target}-${count}`
    };
  });

  await h.runCmd("skills");
  await h.runCmd("mcp");
  await h.runCmd("skills refresh");

  const ctx = await h.emitContext();
  assert.deepEqual(
    ctx.system.map((item) => item.text),
    ["body-skills-3", "body-mcp-2"]
  );
  h.cleanup();
});

test("catalog and not_found emit receipt_markdown without polluting system context", async () => {
  const h = await makeHarness(async (request): Promise<BriefResponse> => {
    if (!request) {
      return {
        status: "catalog",
        receipt_markdown: "| `skills` | Agent skills |"
      };
    }
    return {
      status: "not_found",
      error_kind: "not_found",
      receipt_markdown: "No `context` catalog entry matched `nope`."
    };
  });

  await h.runCmd("");
  await h.runCmd("nope");
  assert.equal(h.synthetic.length, 2);
  assert.match(h.synthetic[0].text, /\| `skills` \|/);
  assert.match(h.synthetic[1].text, /nope/);
  assert.deepEqual((await h.emitContext()).system, []);
  h.cleanup();
});

test("cached missing_api_key and offline errors include subagent fallback hint", async () => {
  const text = formatErrorReceipt({
    status: "error",
    error_kind: "missing_api_key",
    path: "/tmp/cached-gemini-api.md",
    rubric_path:
      "/opt/dotfiles/skills/learn-about/references/briefing-rubric.md",
    receipt_markdown: "learn-about failed: GEMINI_API_KEY not set"
  });
  assert.match(text, /cached-gemini-api\.md/);
  assert.match(
    text,
    /`\/opt\/dotfiles\/skills\/learn-about\/references\/briefing-rubric\.md`/
  );

  const legacy = formatErrorReceipt({
    status: "error",
    error_kind: "offline",
    path: "/tmp/cached-gemini-api.md",
    receipt_markdown: "learn-about failed: offline and no cached copy"
  });
  assert.match(
    legacy,
    /`skills\/learn-about\/references\/briefing-rubric\.md`/
  );

  const cold = formatErrorReceipt({
    status: "error",
    error_kind: "offline",
    receipt_markdown: "learn-about failed: offline and no cached copy"
  });
  assert.doesNotMatch(cold, /briefing-rubric\.md/);
});

test("end-to-end runContextBrief resolves relative dir via real context CLI", async () => {
  const dir = temporary("opencode-learn-about-");
  mkdirSync(join(dir, "docs"), { recursive: true });
  writeFileSync(join(dir, "docs", "note.md"), "OpenCode adapter note.\n");

  const prevOffline = process.env.AGENT_OFFLINE;
  const prevKey = process.env.GEMINI_API_KEY;
  process.env.AGENT_OFFLINE = "1";
  process.env.GEMINI_API_KEY = "";
  try {
    const res = await runContextBrief("./docs, focus on note", dir, resolveContextBin());
    assert.equal(res.status, "ok", JSON.stringify(res));
    assert.match(res.receipt_markdown ?? "", /\*\*Loaded `.*docs`\*\*/);
    assert.match(res.system_context ?? "", /OpenCode adapter note\./);
  } finally {
    if (prevOffline === undefined) delete process.env.AGENT_OFFLINE;
    else process.env.AGENT_OFFLINE = prevOffline;
    if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = prevKey;
  }
});

test("persisted session briefings survive plugin restart", async () => {
  const state = temporary("opencode-la-state-");
  const h1 = await makeHarness(
    async (): Promise<BriefResponse> => ({
      status: "ok",
      target: "skills",
      receipt_markdown: "**Loaded `skills`**",
      system_context: "Persisted skills briefing."
    }),
    "/repo",
    state
  );
  await h1.runCmd("skills", "sess-persist");
  h1.cleanup();

  const h2 = await makeHarness(async () => {
    throw new Error("should not re-run brief");
  }, "/repo", state);
  const ctx = await h2.emitContext("sess-persist", true);
  assert.deepEqual(
    ctx.system.map((item) => item.text),
    ["Persisted skills briefing."]
  );
  h2.cleanup();
});

test("loaded lists pinned briefings and clear drops them without calling context", async () => {
  let calls = 0;
  const h = await makeHarness(async (request): Promise<BriefResponse> => {
    calls++;
    return {
      status: "ok",
      target: request,
      receipt_markdown: `receipt-${request}`,
      system_context: `body-${request}`
    };
  });

  await h.runCmd("skills");
  await h.runCmd("mcp");
  assert.equal(calls, 2);

  await h.runCmd("loaded");
  const listed = h.synthetic[h.synthetic.length - 1].text;
  assert.match(listed, /Loaded `\/learn-about` briefings:/);
  assert.match(listed, /`skills`/);
  assert.match(listed, /`mcp`/);

  await h.runCmd("CLEAR");
  assert.match(h.synthetic[h.synthetic.length - 1].text, /Cleared 2/);
  assert.equal(calls, 2, "lifecycle commands must not call context");
  assert.deepEqual((await h.emitContext()).system, []);

  await h.runCmd("loaded");
  assert.match(
    h.synthetic[h.synthetic.length - 1].text,
    /No `\/learn-about` briefings/
  );
  h.cleanup();
});
