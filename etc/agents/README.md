# Agent integration

This directory holds the configuration that `install.sh` applies to coding
agents (Claude Code, Codex, Antigravity, OpenCode). It is one of several places
that set up an agent; the [matrix](#per-agent-matrix) below lists all of them,
so adding or auditing an agent starts here.

## Layout

```text
etc/agents/
├── AGENTS.md          # Global instructions shared by every agent
├── hooks/             # Hook bodies any agent can run
│   └── ensure-commit-hooks
├── agy/               # Antigravity and Jetski adapters
│   ├── hooks.json
│   ├── hooks/         # PreToolUse, SessionStart, learn-about (PreInvocation)
│   └── statusline.sh
├── claude/            # Claude Code adapters
│   ├── settings.json  # Merged into ~/.claude/settings.json
│   └── statusline.sh
└── opencode/          # OpenCode adapters
    └── plugins/
        ├── ensure-commit-hooks.ts
        └── learn-about.ts
```

- **Top level: shared by every agent.** `AGENTS.md` is written once and linked
  under each agent's own name for its global instructions file.
- **`hooks/`: hook bodies with no agent-specific output.** A script here reads
  the tool-call JSON on stdin, accepts each supported agent's payload shape,
  writes nothing, and always exits 0. An agent whose hook API needs a reply
  (Antigravity must answer `{"decision":"allow"}`) wraps the script; one that
  accepts a silent exit (Claude Code) runs it directly. Keeping the reply in a
  wrapper means no agent's decision format can leak into another: Claude Code,
  for example, reads an `allow` decision as "skip the permission prompt".
  OpenCode exposes hooks through a plugin API rather than a command manifest, so
  `opencode/plugins/ensure-commit-hooks.ts` is a thin adapter that forwards its
  shell command and working directory to the same script.
- **`<agent>/`: adapters for one agent.** These are the files only that agent
  understands: its hook manifest, wrappers that adapt shared hooks to its API,
  and its status line script.

Every path here is resolved through the overlays (`overlay_path` or
`link_overlay_path`), so `~/.private` or `~/.corp` can replace any file by
providing the same relative path. See
[Overlay-aware paths](../../README.md#overlay-aware-paths) for how each one is
applied.

## Per-agent matrix

What each agent receives, and where it comes from. "Manual" means the setting is
configured by hand, as described in the script's header.

| Concern                 | Source                                                       | Claude Code                                                   | Codex                                                       | Antigravity                               | OpenCode                         |
| ----------------------- | ------------------------------------------------------------ | ------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------- | -------------------------------- |
| Global instructions     | `AGENTS.md`, linked by `install.sh`                          | `~/.claude/CLAUDE.md`                                         | `~/.codex/AGENTS.md`                                        | `~/.gemini/GEMINI.md`                     | `~/.config/opencode/AGENTS.md`   |
| Launch wrapper          | `fish/functions/<agent>.fish`                                | Session directory                                             | Sandbox defaults and git hooks                              | None                                      | Binary lookup                    |
| Commit-hook safety net  | `hooks/ensure-commit-hooks`                                  | `~/.claude/settings.json`                                     | `codex.fish` (at launch)                                    | `agy/hooks/PreToolUse`                    | `plugins/ensure-commit-hooks.ts` |
| `/learn-about` priming  | `skills/learn-about/scripts/context`                         | [`plugins/claude/`](../../skills/learn-about/plugins/claude/) | [`plugins/codex/`](../../skills/learn-about/plugins/codex/) | `agy/hooks/learn-about` (`PreInvocation`) | `plugins/learn-about.ts`         |
| Settings                | `claude/settings.json`, merged by `install.sh`               | `~/.claude/settings.json`                                     | None                                                        | None                                      | None                             |
| Status line             | `<agent>/statusline.sh`                                      | Manual                                                        | None                                                        | Manual                                    | None                             |
| Skills                  | `skill` ([agent-config](../../skills/agent-config/SKILL.md)) | Workspace, session, user                                      | Workspace, user                                             | Workspace, session, user                  | Workspace, user                  |
| Command permissions     | `permission` (agent-config)                                  | Yes                                                           | Yes                                                         | Yes                                       | No                               |
| MCP servers             | `mcp` (agent-config)                                         | Yes                                                           | Yes                                                         | No                                        | Yes                              |
| Andon plugin            | [`plugins/andon/`](../../skills/agent-config/plugins/andon/) | `claude/`                                                     | `chatgpt/`                                                  | No                                        | `opencode/`                      |
| Directory pre-approvals | `permission path add`, run by `install.sh`                   | Yes                                                           | Yes                                                         | Yes                                       | No                               |

Codex reads skills from `.agents/skills` in workspaces and `~/.agents/skills` in
user scope, and has no session scope (see
[the agent-config model](../../skills/agent-config/references/model.md#launchers-and-per-session-skills)).
OpenCode reads the same shared `.agents/skills` and `~/.agents/skills`
directories (plus `.claude/skills`), so workspace and user-scope links work
there, with no session scope. The Codex Andon plugin lives in `chatgpt/` because
it also serves the ChatGPT desktop app. `install.sh` links the OpenCode Andon
adapter from `skills/agent-config/plugins/andon/opencode` into
`~/.config/opencode/plugins/andon`; that plugin's README covers manual installs.

For `/learn-about` priming, `skills/learn-about/scripts/context brief --json`
owns bundle loading, distillation, receipt Markdown, and model-context framing.
Each agent gets a thin adapter over that contract (falling back to the
`learn-about` skill when no adapter is enabled):

- **Antigravity:** `agy/hooks/learn-about` (`PreInvocation`) intercepts
  standalone `/learn-about` priming turns in Web/IDE surfaces, failing open in
  `antigravity-cli/` and when cached large bundles need the subagent fallback.
- **OpenCode:** `opencode/plugins/learn-about.ts` (linked by `install.sh`)
  registers `/learn-about` with zero main-model turns and queues each briefing
  via `session.synthetic` (`resume: false`, with the receipt as its
  description), so compaction treats it like any other message.
- **Claude Code:**
  [`skills/learn-about/plugins/claude/`](../../skills/learn-about/plugins/claude/)
  (installed by `install.sh`) registers `/learn-about` via function hooks with
  zero main-model turns and hands loaded briefings to the model as hidden
  command context that compaction treats like any other message.
- **Codex:**
  [`skills/learn-about/plugins/codex/`](../../skills/learn-about/plugins/codex/)
  registers a `UserPromptSubmit` hook matching `$learn-about` and `/learn-about`
  (one echo turn, zero tool calls; fails open for cached large-bundle fallbacks
  and requires one-time hook trust review).

## Adding an agent

1. **Instructions:** in `feature_agents` in `install.sh`, link `AGENTS.md` to
   the agent's global instructions path, gated on the agent's binary.
1. **Launcher:** add `fish/functions/<agent>.fish` only if the agent needs
   per-session directory wiring, sandbox flags, or launch-time `hook apply`
   (when it lacks a pre-tool hook).
1. **Adapters:** put files only this agent reads under `etc/agents/<agent>/`,
   and link or register them in `feature_agents`. Add a row to the
   [Overlay-aware paths](../../README.md#overlay-aware-paths) table for each.
1. **Shared hooks:** if the agent has a pre-tool hook, run
   `hooks/ensure-commit-hooks` from it, wrapping it if the agent requires a
   reply (or adapting it in the agent's plugin, as OpenCode does), and extend
   that script's payload parsing if the agent's JSON shape differs.
1. **Tools:** add a backend to `skill`, `permission` or `mcp` in
   `skills/agent-config/scripts/` where the agent has the matching feature.
1. **Matrix:** add the agent's column above.
