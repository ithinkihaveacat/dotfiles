import { atom, read, update } from "claude-code";
import type { EngineInterface, Register } from "claude-code";

import type { BriefResponse } from "../types";

type Engine = EngineInterface;

const CLI_TIMEOUT_MS = 180_000;

const briefings = atom(
  { plugin: "learn-about", key: "briefings" } as const,
  {} as Record<string, string>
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
    return (
      `${base}\n\n` +
      `Raw bundle is already saved at \`${response.path}\`. ` +
      "Ask Claude to delegate that file to a read-only subagent using " +
      "`skills/learn-about/references/briefing-rubric.md` (or set `GEMINI_API_KEY` / `AGENT_OFFLINE=0`)."
    );
  }

  return base;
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

export const register: Register = (on) => {
  on("session.start", async ($, e, next) => {
    const started = await next(e);
    await $.command.register({
      name: "learn-about",
      description: "Load or distill reference documentation into context",
      argumentHint: "[topic|catalog|URL|path] [focus]"
    });

    return started;
  });

  on("command.run", { command: "learn-about" }, async ($, e) => {
    const request = e.args.trim();
    const result = await runBrief($, request);
    if (result.status === "ok") {
      const sysText = result.system_context ?? result.briefing ?? "";
      if (sysText.length > 0) {
        const key = result.target || request || "default";
        await update($, briefings, (prev) => ({ ...prev, [key]: sysText }));
      }

      return {
        text:
          result.receipt_markdown ?? `Loaded \`${result.target ?? "context"}\`.`
      };
    }
    if (result.status === "catalog" || result.status === "not_found") {
      return { text: result.receipt_markdown ?? result.error ?? "" };
    }

    return { text: formatErrorReceipt(result) };
  });

  on("prompt.compose", async ($, e, next) => {
    const composed = await next(e);
    const loaded = await read($, briefings);
    const texts = Object.values(loaded);
    if (texts.length === 0) return composed;

    return {
      sections: [
        ...composed.sections,
        {
          id: "learn-about:context",
          text: texts.join("\n\n---\n\n"),
          scope: "session" as const
        }
      ]
    };
  });
};
