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
  type PluginContext
} from "../plugins/learn-about.ts";

const temporaryDirs: string[] = [];
const SYSTEM_CONTEXT =
  "Loaded authoritative reference context for `./doc`.\n\n" +
  "The codeword is PERIWINKLE-9.";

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

type SyntheticCall = {
  sessionID: string;
  text: string;
  description?: string;
  resume?: boolean;
};

async function makeHarness(runner: BriefRunner, cwd = "/repo/work") {
  const commands = new Map<
    string,
    {
      execute(input: {
        sessionID: string;
        prompt: { text?: string };
      }): Promise<void>;
    }
  >();
  const synthetics: SyntheticCall[] = [];

  // Deliberately no session hook or event stream: the adapter must not pin
  // context or watch compaction.
  const ctx: PluginContext = {
    session: {
      get: async () => ({ location: { directory: cwd } }),
      synthetic: async (input) => {
        synthetics.push(input);
        return {};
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

  const cleanup = await setup(ctx, runner);

  async function runCmd(text: string, sessionID = "s1") {
    const cmd = commands.get("learn-about");
    assert.ok(cmd, "learn-about command should be registered");
    await cmd.execute({ sessionID, prompt: { text } });
  }

  return { runCmd, synthetics, cleanup };
}

function okResponse(target = "./doc"): BriefResponse {
  return {
    status: "ok",
    target,
    receipt_markdown: `**Loaded \`${target}\`** — direct`,
    system_context: SYSTEM_CONTEXT
  };
}

test("load queues one hidden briefing with the receipt and starts no turn", async () => {
  const h = await makeHarness(async () => okResponse());

  await h.runCmd("./doc");
  assert.equal(h.synthetics.length, 1);
  const sent = h.synthetics[0];
  assert.equal(sent.sessionID, "s1");
  assert.equal(sent.resume, false);
  assert.equal(sent.description, "**Loaded `./doc`** — direct");
  assert.equal(sent.text, SYSTEM_CONTEXT);
  h.cleanup();
});

test("catalog and errors are queued as hidden messages without a turn", async () => {
  const h = await makeHarness(async (request): Promise<BriefResponse> => {
    if (!request) {
      return {
        status: "catalog",
        receipt_markdown: "| `skills` | Agent skills |"
      };
    }
    if (request === "big") {
      return {
        status: "error",
        error_kind: "offline",
        error: "offline and no cached copy",
        path: "/tmp/cached-gemini-api.md",
        rubric_path: "/opt/dotfiles/skills/learn-about/references/briefing-rubric.md",
        receipt_markdown: "learn-about failed: offline and no cached copy"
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
  await h.runCmd("big");

  assert.equal(h.synthetics.length, 3);
  assert.ok(h.synthetics.every((call) => call.resume === false));
  assert.match(h.synthetics[0].description ?? "", /\| `skills` \|/);
  assert.match(h.synthetics[1].description ?? "", /nope/);
  assert.match(h.synthetics[2].description ?? "", /briefing-rubric\.md/);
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
  assert.match(legacy, /`skills\/learn-about\/references\/briefing-rubric\.md`/);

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
