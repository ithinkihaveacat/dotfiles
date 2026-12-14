// OpenCode V2 adapter for `/learn-about` priming.
// Tests: ../tests/learn-about.test.ts
//
// Registers a `/learn-about` slash command that runs `context brief --request
// ... --json` locally with zero main-model turns, prints the shared
// `receipt_markdown` via a synthetic session message, and injects loaded
// `system_context` briefings into subsequent primary model requests via the
// `session:context` hook (surviving compaction). `/learn-about loaded` lists
// pinned briefings and `/learn-about clear` drops them.
//
// Loaded as a plain V2 plugin definition (`id` + `setup`), so no runtime import
// of `@opencode/plugin` or build step is needed.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const TIMEOUT_MS = 180_000;
const MAX_BUFFER_BYTES = 16 * 1024 * 1024;
const MAX_SESSIONS = 128;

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

export type SessionContextEvent = {
  sessionID: string;
  system: { type: string; text: string }[];
  tools?: Record<string, unknown>;
};

export type PluginContext = {
  session?: {
    get?(input: {
      sessionID: string;
    }): Promise<{ location?: { directory?: string } }>;
    synthetic(input: { sessionID: string; text: string }): Promise<unknown>;
    hook(
      name: "context",
      callback: (event: SessionContextEvent) => Promise<void> | void
    ): Promise<unknown>;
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
    const rubricPath =
      response.rubric_path ?? "skills/learn-about/references/briefing-rubric.md";
    return (
      `${base}\n\n` +
      `Raw bundle is already saved at \`${response.path}\`. ` +
      "Ask the agent to delegate that file to a read-only subagent using " +
      `\`${rubricPath}\` (or set \`GEMINI_API_KEY\` / \`AGENT_OFFLINE=0\`).`
    );
  }
  return base;
}

export function stateDir(): string {
  const override = process.env.LEARN_ABOUT_STATE_DIR;
  if (override) return override;
  const xdg = process.env.XDG_STATE_HOME || join(homedir(), ".local", "state");
  return join(xdg, "learn-about", "opencode");
}

function sessionStatePath(dir: string, sessionID: string): string {
  const key = createHash("sha256").update(sessionID).digest("hex");
  return join(dir, `${key}.json`);
}

function readPersistedBriefings(
  dir: string,
  sessionID: string
): Map<string, string> {
  const result = new Map<string, string>();
  try {
    const raw = readFileSync(sessionStatePath(dir, sessionID), "utf8");
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof v === "string" && v.length > 0) result.set(k, v);
      }
    }
  } catch {
    // Missing or unreadable state is treated as empty.
  }
  return result;
}

function writePersistedBriefings(
  dir: string,
  sessionID: string,
  entries: Map<string, string>
): void {
  try {
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const target = sessionStatePath(dir, sessionID);
    const tmp = `${target}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(Object.fromEntries(entries)), {
      mode: 0o600
    });
    renameSync(tmp, target);
  } catch {
    // Persistence failure must never break in-memory priming.
  }
}

function removePersistedBriefings(dir: string, sessionID: string): void {
  try {
    rmSync(sessionStatePath(dir, sessionID), { force: true });
  } catch {
    // Removal failure must never break the command.
  }
}

function formatSize(text: string): string {
  const bytes = Buffer.byteLength(text, "utf8");
  return bytes < 1024 ? `${bytes} B` : `${Math.round(bytes / 1024)} KB`;
}

export async function setup(
  ctx: PluginContext,
  runBrief: BriefRunner = (request, cwd) => runContextBrief(request, cwd),
  persistDir: string | null = stateDir()
) {
  if (!ctx.command || !ctx.session) return () => {};
  const briefingsBySession = new Map<string, Map<string, string>>();

  function getSessionEntries(sessionID: string): Map<string, string> {
    let entries = briefingsBySession.get(sessionID);
    if (!entries) {
      if (briefingsBySession.size >= MAX_SESSIONS) {
        const oldest = briefingsBySession.keys().next().value;
        if (oldest !== undefined) briefingsBySession.delete(oldest);
      }
      entries = persistDir
        ? readPersistedBriefings(persistDir, sessionID)
        : new Map<string, string>();
      briefingsBySession.set(sessionID, entries);
    }
    return entries;
  }

  function storeBriefing(sessionID: string, target: string, text: string) {
    const entries = getSessionEntries(sessionID);
    entries.set(target, text);
    if (persistDir) writePersistedBriefings(persistDir, sessionID, entries);
  }

  async function handleLifecycle(sessionID: string, action: string) {
    const entries = getSessionEntries(sessionID);
    if (action === "clear") {
      const count = entries.size;
      entries.clear();
      if (persistDir) removePersistedBriefings(persistDir, sessionID);
      await ctx.session!.synthetic({
        sessionID,
        text:
          count === 0
            ? "No `/learn-about` briefings were loaded in this session."
            : `Cleared ${count} \`/learn-about\` briefing${count === 1 ? "" : "s"} from this session.`
      });
      return;
    }
    if (entries.size === 0) {
      await ctx.session!.synthetic({
        sessionID,
        text: "No `/learn-about` briefings are loaded in this session."
      });
      return;
    }
    const lines = ["Loaded `/learn-about` briefings:"];
    for (const [target, text] of entries) {
      lines.push(`- \`${target}\` (${formatSize(text)})`);
    }
    await ctx.session!.synthetic({ sessionID, text: lines.join("\n") });
  }

  await ctx.command.transform((editor) => {
    editor.add({
      name: "learn-about",
      description: "Load, list, or clear reference documentation in context",
      execute: async ({ sessionID, prompt }) => {
        let cwd: string | undefined;
        try {
          const session = await ctx.session?.get?.({ sessionID });
          cwd = session?.location?.directory;
        } catch {
          cwd = undefined;
        }
        const request = (prompt.text ?? "").trim();
        const action = request.toLowerCase();
        if (action === "clear" || action === "loaded") {
          await handleLifecycle(sessionID, action);
          return;
        }
        const result = await runBrief(request, cwd);
        if (result.status === "ok") {
          const sysText = result.system_context ?? result.briefing ?? "";
          if (sysText) {
            storeBriefing(sessionID, result.target || request || "default", sysText);
          }
          await ctx.session!.synthetic({
            sessionID,
            text: result.receipt_markdown ?? `Loaded \`${result.target ?? "context"}\`.`
          });
          return;
        }
        if (result.status === "catalog" || result.status === "not_found") {
          await ctx.session!.synthetic({
            sessionID,
            text: result.receipt_markdown ?? result.error ?? ""
          });
          return;
        }
        await ctx.session!.synthetic({
          sessionID,
          text: formatErrorReceipt(result)
        });
      }
    });
  });

  await ctx.session.hook("context", (event) => {
    if (!event.tools || Object.keys(event.tools).length === 0) return;
    const entries = getSessionEntries(event.sessionID);
    if (entries.size === 0) return;
    for (const text of entries.values()) {
      event.system.push({ type: "text", text });
    }
  });

  return () => {
    briefingsBySession.clear();
  };
}

export default {
  id: "dotfiles.learn-about",
  setup
};
