// OpenCode V2 adapter for `/learn-about` priming.
// Tests: ../tests/learn-about.test.ts
//
// Registers a `/learn-about` slash command that runs `context brief --request
// ... --json` locally and queues the result as one synthetic message with
// `resume: false`. The user sees the Load Receipt through the message
// description; the model reads the full briefing on the next turn, so the
// command does not start a turn of its own.
//
// The briefing is then an ordinary conversation message: compaction may
// summarize or drop it, and nothing is re-injected. No state is written to
// disk.
//
// Loaded as a plain V2 plugin definition (`id` + `setup`), so no runtime import
// of `@opencode/plugin` or build step is needed.

import { execFile } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TIMEOUT_MS = 180_000;
const MAX_BUFFER_BYTES = 16 * 1024 * 1024;
const FALLBACK_RUBRIC_PATH = "skills/learn-about/references/briefing-rubric.md";

export type BriefResponse = {
  status: "ok" | "catalog" | "not_found" | "error";
  target?: string;
  error_kind?: string;
  error?: string;
  path?: string;
  rubric_path?: string;
  briefing?: string;
  receipt_markdown?: string;
  system_context?: string;
};

export type BriefRunner = (
  request: string,
  cwd?: string
) => Promise<BriefResponse>;

export type SyntheticInput = {
  sessionID: string;
  text: string;
  description?: string;
  resume?: boolean;
};

export type PluginContext = {
  session?: {
    get?(input: {
      sessionID: string;
    }): Promise<{ location?: { directory?: string } }>;
    synthetic(input: SyntheticInput): Promise<unknown>;
  };
  command?: {
    transform(
      callback: (editor: {
        add(command: {
          name: string;
          description: string;
          execute(input: {
            sessionID: string;
            prompt: { text?: string };
          }): Promise<void>;
        }): void;
      }) => void
    ): Promise<unknown>;
  };
};

export function resolveContextBin(): string {
  const override = process.env.CONTEXT_BIN;
  if (override && existsSync(override)) return override;
  try {
    const here = dirname(realpathSync(fileURLToPath(import.meta.url)));
    const repoScript = join(
      here,
      "..",
      "..",
      "..",
      "..",
      "skills",
      "learn-about",
      "scripts",
      "context"
    );
    if (existsSync(repoScript)) return repoScript;
  } catch {
    // Fall back to `context` on PATH.
  }
  return "context";
}

export function runContextBrief(
  request: string,
  cwd?: string,
  bin: string = resolveContextBin()
): Promise<BriefResponse> {
  return new Promise((resolve) => {
    execFile(
      bin,
      ["brief", "--request", request, "--json"],
      {
        cwd: cwd && existsSync(cwd) ? cwd : undefined,
        timeout: TIMEOUT_MS,
        maxBuffer: MAX_BUFFER_BYTES,
        windowsHide: true
      },
      (error, stdout, stderr) => {
        const trimmed = stdout.trim();
        if (trimmed) {
          try {
            const parsed = JSON.parse(trimmed) as BriefResponse;
            if (parsed && typeof parsed.status === "string") {
              resolve(parsed);
              return;
            }
          } catch {
            // Fall through to stderr/error reporting.
          }
        }
        const detail =
          stderr.trim().split("\n").slice(0, 5).join(" ").trim() ||
          (error ? error.message : "context brief returned empty output");
        resolve({
          status: "error",
          error_kind: "runtime",
          error: detail,
          receipt_markdown: `learn-about failed: ${detail}`
        });
      }
    );
  });
}

export function formatErrorReceipt(response: BriefResponse): string {
  const base =
    response.receipt_markdown ||
    `learn-about failed: ${response.error || "unknown error"}`;
  if (
    (response.error_kind === "missing_api_key" ||
      response.error_kind === "offline") &&
    response.path
  ) {
    const rubricPath = response.rubric_path ?? FALLBACK_RUBRIC_PATH;
    return (
      `${base}\n\n` +
      `Raw bundle is already saved at \`${response.path}\`. ` +
      "Ask the agent to delegate that file to a read-only subagent using " +
      `\`${rubricPath}\` (or set \`GEMINI_API_KEY\` / \`AGENT_OFFLINE=0\`).`
    );
  }
  return base;
}

export async function setup(
  ctx: PluginContext,
  runBrief: BriefRunner = (request, cwd) => runContextBrief(request, cwd)
) {
  if (!ctx.command || !ctx.session) return () => {};

  // Queue a message the model reads on the next turn without starting one. The
  // description is what the transcript shows instead of the full text.
  async function queueMessage(
    sessionID: string,
    text: string,
    description: string
  ): Promise<void> {
    await ctx.session!.synthetic({
      sessionID,
      text,
      description,
      resume: false
    });
  }

  await ctx.command.transform((editor) => {
    editor.add({
      name: "learn-about",
      description: "Load or distill reference documentation into context",
      execute: async ({ sessionID, prompt }) => {
        let cwd: string | undefined;
        try {
          const session = await ctx.session?.get?.({ sessionID });
          cwd = session?.location?.directory;
        } catch {
          cwd = undefined;
        }
        const result = await runBrief((prompt.text ?? "").trim(), cwd);
        if (result.status === "ok") {
          const sysText = result.system_context ?? result.briefing ?? "";
          const receipt =
            result.receipt_markdown ??
            `Loaded \`${result.target ?? "context"}\`.`;
          await queueMessage(sessionID, sysText || receipt, receipt);
          return;
        }
        const text =
          result.status === "catalog" || result.status === "not_found"
            ? result.receipt_markdown ?? result.error ?? ""
            : formatErrorReceipt(result);
        await queueMessage(sessionID, text, text);
      }
    });
  });

  return () => {};
}

export default {
  id: "dotfiles.learn-about",
  setup
};
