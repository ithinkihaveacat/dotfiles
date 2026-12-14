import { expect, mock, test } from "claude-code/testing";
import type {
  CommandRunInput,
  CommandRunResult,
  On,
  SessionAppendInput,
  SessionMessage,
  TurnCompleteInput,
  TurnCompleteResult
} from "claude-code";

const SYSTEM_CONTEXT =
  "Loaded authoritative reference context for `./doc` (probe).\n\n" +
  "The codeword is PERIWINKLE-4471.";

type Stub = { calls: string[][] };

// Stand in for the `context` CLI: the plugin's only process call.
function stubContext(on: On, response: object): Stub {
  const stub: Stub = { calls: [] };
  on("fs.exists", () => ({ value: false }));
  on("session.cwd", () => ({ value: "" }));
  on("process.run", (_, e) => {
    stub.calls.push([...e.argv]);

    return {
      value: {
        exitCode: 0,
        stdout: JSON.stringify(response),
        stderr: "",
        isStdoutTruncated: false,
        isStderrTruncated: false
      }
    };
  });

  return stub;
}

type CommandRunner = {
  command: { run: (input: CommandRunInput) => Promise<CommandRunResult> };
};

// Run `/learn-about <args>` as typed in the composer.
function learnAbout($: CommandRunner, args: string): Promise<CommandRunResult> {
  return $.command.run({
    command: "learn-about",
    args,
    origin: { kind: "composer" },
    presentation: { isFullscreen: false, columns: 80 }
  });
}

const OK = {
  status: "ok",
  target: "./doc",
  receipt_markdown: "**Loaded `./doc`** — direct",
  system_context: SYSTEM_CONTEXT
};

function message(role: "user" | "assistant", text: string): SessionMessage {
  return { role, text, toolUses: [] };
}

const SUMMARY = message("user", "Summary of the conversation so far.");
const KEPT = message("assistant", "Most recent reply.");

function notes(rows: readonly SessionAppendInput[]): string[] {
  return rows
    .filter((row) => row.door === "note")
    .map((row) =>
      row.message.content
        .map((block) => (block.type === "text" ? block.text : ""))
        .join("")
    );
}

test("a loaded briefing reaches the model as hidden command context", async ($, on) => {
  const stub = stubContext(on, OK);
  const ran = await learnAbout($, "./doc");

  expect(stub.calls).toEqual([
    ["context", "brief", "--request", "./doc", "--json"]
  ]);
  expect(ran.text).toBe("**Loaded `./doc`** — direct");
  expect(ran.context).toEqual([SYSTEM_CONTEXT]);
});

test("loaded and clear manage briefings without running context", async ($, on) => {
  const stub = stubContext(on, OK);
  const empty = await learnAbout($, "loaded");
  expect(empty.text).toContain("No `/learn-about` briefings are loaded");

  await learnAbout($, "./doc");
  const listed = await learnAbout($, "LOADED");
  expect(listed.text).toContain("- `./doc` (");

  const cleared = await learnAbout($, "clear");
  expect(cleared.text).toContain("Cleared 1 `/learn-about` briefing from");
  expect(cleared.context?.[0]).toContain(
    "cleared the `/learn-about` briefings for `./doc`"
  );

  const after = await learnAbout($, "loaded");
  expect(after.text).toContain("No `/learn-about` briefings are loaded");
  expect(stub.calls.length).toBe(1);
});

test("a compaction before the model reads a briefing adds it back as a hidden row", async ($, on) => {
  stubContext(on, OK);
  const session = mock.session(on);
  on("session.compact", () => ({ messages: [SUMMARY, KEPT] }));
  await learnAbout($, "./doc");

  const compacted = await $.session.compact({
    trigger: "manual",
    messages: [SUMMARY, KEPT]
  });
  expect(compacted.messages?.map((m) => m.text)).toEqual([
    SUMMARY.text,
    KEPT.text
  ]);
  const added = notes(session.appended());
  expect(added.length).toBe(1);
  expect(added[0]).toContain("just before this compaction");
  expect(added[0]).toContain("PERIWINKLE-4471");
});

test("compaction is left alone with nothing loaded or after clear", async ($, on) => {
  stubContext(on, OK);
  const session = mock.session(on);
  on("session.compact", () => ({ messages: [SUMMARY, KEPT] }));

  await $.session.compact({ trigger: "manual", messages: [SUMMARY, KEPT] });
  await learnAbout($, "./doc");
  await learnAbout($, "clear");
  await $.session.compact({ trigger: "manual", messages: [SUMMARY, KEPT] });
  expect(notes(session.appended())).toEqual([]);
});

test("offline errors point at the resolved rubric path", async ($, on) => {
  stubContext(on, {
    status: "error",
    error_kind: "offline",
    error: "offline",
    path: "/tmp/bundle.md",
    rubric_path: "/opt/skills/learn-about/references/briefing-rubric.md",
    receipt_markdown: "learn-about failed: offline"
  });
  const ran = await learnAbout($, "big-topic");

  expect(ran.text).toContain("`/tmp/bundle.md`");
  expect(ran.text).toContain(
    "`/opt/skills/learn-about/references/briefing-rubric.md`"
  );
  expect(ran.context).toBeUndefined();
});

test("a subagent's compaction never gets the briefings", async ($, on) => {
  stubContext(on, OK);
  const session = mock.session(on);
  on("session.compact", () => ({ messages: [SUMMARY, KEPT] }));
  await learnAbout($, "./doc");

  await $.session.compact({
    trigger: "auto",
    agentId: "a1",
    messages: [SUMMARY, KEPT]
  });
  expect(notes(session.appended())).toEqual([]);
});

test("a precomputed compaction adds nothing until it is installed", async ($, on) => {
  stubContext(on, OK);
  const session = mock.session(on);
  on("session.compact", () => ({ messages: [SUMMARY, KEPT] }));
  await learnAbout($, "./doc");

  await $.session.compact({ trigger: "precompute", messages: [SUMMARY, KEPT] });
  expect(notes(session.appended())).toEqual([]);
});

type TurnRunner = {
  turn: {
    complete: (input: TurnCompleteInput) => Promise<TurnCompleteResult>;
  };
};

// End a model turn, the main conversation's unless `agentId` is given.
function endTurn(
  $: TurnRunner,
  reason: "answer" | "aborted",
  agentId?: string
): Promise<TurnCompleteResult> {
  return $.turn.complete({
    answer: "ok",
    durationMs: 1,
    isAborted: reason === "aborted",
    turnId: "t1",
    reason,
    ...(agentId === undefined ? {} : { agentId })
  });
}

test("once the model has answered, compaction summarizes briefings like any message", async ($, on) => {
  stubContext(on, OK);
  const session = mock.session(on);
  on("session.compact", () => ({ messages: [SUMMARY, KEPT] }));
  on("turn.complete", (_, e) => ({ text: e.answer }));
  await learnAbout($, "./doc");

  await endTurn($, "answer");
  await $.session.compact({ trigger: "auto", messages: [SUMMARY, KEPT] });
  expect(notes(session.appended())).toEqual([]);

  const listed = await learnAbout($, "loaded");
  expect(listed.text).toContain("- `./doc` (");
});

test("an interrupted or subagent turn does not count as read", async ($, on) => {
  stubContext(on, OK);
  const session = mock.session(on);
  on("session.compact", () => ({ messages: [SUMMARY, KEPT] }));
  on("turn.complete", (_, e) => ({ text: e.answer }));
  await learnAbout($, "./doc");

  await endTurn($, "aborted");
  await endTurn($, "answer", "a1");
  await $.session.compact({ trigger: "auto", messages: [SUMMARY, KEPT] });
  // Re-added again on a second compaction before the model answers.
  await $.session.compact({ trigger: "auto", messages: [SUMMARY, KEPT] });
  expect(notes(session.appended()).length).toBe(2);
});
