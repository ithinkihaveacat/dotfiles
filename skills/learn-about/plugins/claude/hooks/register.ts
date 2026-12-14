import { atom, read, update } from "claude-code";
import type { CommandRunResult, EngineInterface, Register } from "claude-code";

import type { BriefResponse } from "../types";

type Engine = EngineInterface;

const CLI_TIMEOUT_MS = 180_000;
const FALLBACK_RUBRIC_PATH = "skills/learn-about/references/briefing-rubric.md";

// Briefings loaded in this session, keyed by target. They reach the model as
// hidden messages from the command (not the system prompt, which Claude Code
// fixes once a thread has sent it), so compaction treats them like any other
// message once the model has read them.
const briefings = atom(
  { plugin: "learn-about", key: "briefings" } as const,
  {} as Record<string, string>
);

// Targets loaded since the main conversation's last answered turn: a
// compaction before the model has read them adds them back, so it never
// summarizes a briefing the model has not seen whole.
const unread = atom(
  { plugin: "learn-about", key: "unread" } as const,
  [] as string[]
);

async function contextPath($: Engine): Promise<string> {
  const skillScript = `${$.plugin.root}/../../scripts/context`;

  return (await $.fs.exists(skillScript)) ? skillScript : "context";
}

function formatErrorReceipt(response: BriefResponse): string {
  const base =
    response.receipt_markdown ??
    `learn-about failed: ${response.error ?? "unknown error"}`;
  if (
    (response.error_kind === "missing_api_key" ||
      response.error_kind === "offline") &&
    response.path
  ) {
    const rubricPath = response.rubric_path ?? FALLBACK_RUBRIC_PATH;

    return (
      `${base}\n\n` +
      `Raw bundle is already saved at \`${response.path}\`. ` +
      "Ask Claude to delegate that file to a read-only subagent using " +
      `\`${rubricPath}\` (or set \`GEMINI_API_KEY\` / \`AGENT_OFFLINE=0\`).`
    );
  }

  return base;
}

function formatSize(text: string): string {
  const bytes = new TextEncoder().encode(text).length;

  return bytes < 1024 ? `${bytes} B` : `${Math.round(bytes / 1024)} KB`;
}

function formatTargets(targets: readonly string[]): string {
  return targets.map((t) => `\`${t}\``).join(", ");
}

async function runBrief($: Engine, request: string): Promise<BriefResponse> {
  const bin = await contextPath($);
  const cwd = await $.session.cwd();
  const argv =
    cwd.length > 0
      ? [
          "sh",
          "-c",
          'cd "$1" && shift && exec "$@"',
          "_",
          cwd,
          bin,
          "brief",
          "--request",
          request,
          "--json"
        ]
      : [bin, "brief", "--request", request, "--json"];

  let ran;
  try {
    ran = await $.process.run(argv, { timeoutMs: CLI_TIMEOUT_MS });
  } catch (err) {
    const detail = `cannot run ${bin}: ${String(err)}`;

    return {
      status: "error",
      error_kind: "runtime",
      error: detail,
      receipt_markdown: `learn-about failed: ${detail}`
    };
  }

  const trimmed = ran.stdout.trim();
  if (trimmed.length > 0) {
    try {
      const parsed = JSON.parse(trimmed) as BriefResponse;
      if (parsed && typeof parsed.status === "string") return parsed;
    } catch {
      // Fall through to stderr reporting.
    }
  }

  const detail =
    ran.stderr.trim().split("\n").slice(0, 5).join(" ").trim() ||
    `${bin} exited ${ran.exitCode}`;

  return {
    status: "error",
    error_kind: "runtime",
    error: detail,
    receipt_markdown: `learn-about failed: ${detail}`
  };
}

async function listLoaded($: Engine): Promise<CommandRunResult> {
  const loaded = await read($, briefings);
  const entries = Object.entries(loaded);
  if (entries.length === 0) {
    return { text: "No `/learn-about` briefings are loaded in this session." };
  }
  const lines = ["Loaded `/learn-about` briefings:"];
  for (const [target, text] of entries) {
    lines.push(`- \`${target}\` (${formatSize(text)})`);
  }

  return { text: lines.join("\n") };
}

async function clearLoaded($: Engine): Promise<CommandRunResult> {
  const targets = Object.keys(await read($, briefings));
  if (targets.length === 0) {
    return { text: "No `/learn-about` briefings were loaded in this session." };
  }
  await update($, briefings, () => ({}));
  await update($, unread, () => []);
  const count = targets.length;

  return {
    text:
      `Cleared ${count} \`/learn-about\` briefing${count === 1 ? "" : "s"} ` +
      "from this session. Messages already sent stay in the conversation " +
      "until it is compacted or cleared.",
    // The briefings are already in the transcript; tell the model to stop
    // treating them as loaded reference context.
    context: [
      `The user cleared the \`/learn-about\` briefings for ${formatTargets(targets)}. ` +
        "Do not treat them as loaded reference context any more."
    ]
  };
}

function formatReAdded(texts: readonly string[]): string {
  return (
    "Reference context loaded by `/learn-about` just before this compaction, " +
    "re-added so it is read whole:\n\n" +
    texts.join("\n\n---\n\n")
  );
}

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    const started = await next(e);
    await $.command.register({
      name: "learn-about",
      description: "Load, list, or clear reference documentation in context",
      argumentHint: "[topic|catalog|URL|path|loaded|clear] [focus]"
    });

    return started;
  });

  on("command.run", { command: "learn-about" }, async ($, e) => {
    const request = e.args.trim();
    // Handled before `context` runs so these words never fuzzy-route to a topic.
    const action = request.toLowerCase();
    if (action === "loaded") return listLoaded($);
    if (action === "clear") return clearLoaded($);

    const result = await runBrief($, request);
    if (result.status === "ok") {
      const sysText = result.system_context ?? result.briefing ?? "";
      const text =
        result.receipt_markdown ?? `Loaded \`${result.target ?? "context"}\`.`;
      if (sysText.length === 0) return { text };
      const key = result.target || request || "default";
      await update($, briefings, (prev) => ({ ...prev, [key]: sysText }));
      await update($, unread, (prev) => [
        ...prev.filter((t) => t !== key),
        key
      ]);

      return { text, context: [sysText] };
    }
    if (result.status === "catalog" || result.status === "not_found") {
      return { text: result.receipt_markdown ?? result.error ?? "" };
    }

    return { text: formatErrorReceipt(result) };
  });

  on("session.compact", async ($, e, next) => {
    const compacted = await next(e);
    // Only the main conversation's installed compactions: a subagent never had
    // the briefings, and a precomputed summary is re-dispatched when installed.
    if (e.agentId !== undefined || e.trigger === "precompute") return compacted;
    if (compacted.messages === undefined) return compacted;
    const loaded = await read($, briefings);
    const texts = (await read($, unread))
      .map((target) => loaded[target])
      .filter((text): text is string => text !== undefined);
    if (texts.length === 0) return compacted;
    // A hidden row the model reads: the engine stores it with the next request,
    // after the summary and never between a tool call and its result.
    await $.session.append({
      message: {
        type: "user",
        content: [{ type: "text", text: formatReAdded(texts) }]
      }
    });

    return compacted;
  });

  on("turn.complete", async ($, e, next) => {
    const completed = await next(e);
    // An answered main turn has read every briefing loaded before it; from now
    // on compaction may summarize them like any other message.
    if (e.agentId === undefined && e.reason === "answer") {
      await update($, unread, () => []);
    }

    return completed;
  });
};
