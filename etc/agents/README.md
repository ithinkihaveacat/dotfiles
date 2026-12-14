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
│   ├── hooks/         # PreToolUse, SessionStart
│   └── statusline.sh
├── claude/            # Claude Code adapters
│   ├── settings.json  # Merged into ~/.claude/settings.json
│   └── statusline.sh
├── codex/
│   └── codex-remote-control.service  # Optional Linux user service
└── opencode/          # OpenCode adapters
    └── plugins/
        └── ensure-commit-hooks.ts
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

Every path installed by `install.sh` is resolved through the overlays
(`overlay_path` or `link_overlay_path`), so `~/.private` or `~/.corp` can
replace any file by providing the same relative path. See
[Overlay-aware paths](../../README.md#overlay-aware-paths) for how each one is
applied.

## Per-agent matrix

What each agent receives, and where it comes from. "Manual" means the setting is
configured by hand, as described in the script's header.

| Concern                 | Source                                                       | Claude Code               | Codex                          | Antigravity              | OpenCode                         |
| ----------------------- | ------------------------------------------------------------ | ------------------------- | ------------------------------ | ------------------------ | -------------------------------- |
| Global instructions     | `AGENTS.md`, linked by `install.sh`                          | `~/.claude/CLAUDE.md`     | `~/.codex/AGENTS.md`           | `~/.gemini/GEMINI.md`    | `~/.config/opencode/AGENTS.md`   |
| Launch wrapper          | `fish/functions/<agent>.fish`                                | Session directory         | Sandbox defaults and git hooks | None                     | Binary lookup                    |
| Commit-hook safety net  | `hooks/ensure-commit-hooks`                                  | `~/.claude/settings.json` | `codex.fish` (at launch)       | `agy/hooks/PreToolUse`   | `plugins/ensure-commit-hooks.ts` |
| Settings                | `claude/settings.json`, merged by `install.sh`               | `~/.claude/settings.json` | None                           | None                     | None                             |
| Status line             | `<agent>/statusline.sh`                                      | Manual                    | None                           | Manual                   | None                             |
| Skills                  | `skill` ([agent-config](../../skills/agent-config/SKILL.md)) | Workspace, session, user  | Workspace, user                | Workspace, session, user | Workspace, user                  |
| Command permissions     | `permission` (agent-config)                                  | Yes                       | Yes                            | Yes                      | No                               |
| MCP servers             | `mcp` (agent-config)                                         | Yes                       | Yes                            | No                       | Yes                              |
| Andon plugin            | [`plugins/andon/`](../../skills/agent-config/plugins/andon/) | `claude/`                 | `chatgpt/`                     | No                       | `opencode/`                      |
| Directory pre-approvals | `permission path add`, run by `install.sh`                   | Yes                       | Yes                            | Yes                      | No                               |

Codex reads skills from `.agents/skills` in workspaces and `~/.agents/skills` in
user scope, and has no session scope (see
[the agent-config model](../../skills/agent-config/references/model.md#launchers-and-per-session-skills)).
OpenCode reads the same shared `.agents/skills` and `~/.agents/skills`
directories (plus `.claude/skills`), so workspace and user-scope links work
there, with no session scope. The Codex Andon plugin lives in `chatgpt/` because
it also serves the ChatGPT desktop app. `install.sh` links the OpenCode Andon
adapter from `skills/agent-config/plugins/andon/opencode` into
`~/.config/opencode/plugins/andon`; that plugin's README covers manual installs.

## Headless Codex on Linux

The experimental
[Codex Remote Control](https://developers.openai.com/codex/cli/reference/#codex-remote-control)
can pair a Linux host with ChatGPT mobile without a desktop app. Mobile support
varies by app version. Enable this only on a host you want to control remotely.
The normal dotfiles install leaves it disabled.

Use the CLI installed by `agent install codex` in `~/.local/bin`. Sign in with
ChatGPT if needed, then enable the service as the same user who will run Codex.

```sh
~/.local/bin/codex login --device-auth
systemctl --user enable --now ~/.dotfiles/etc/agents/codex/codex-remote-control.service
~/.local/bin/codex remote-control pair
```

In ChatGPT mobile, select the same account and workspace, open Codex or Remote,
and enter the short-lived code under manual pairing. Keep the code private. If
it expires, run the pairing command again. For startup at boot and continued
access after logout, enable lingering with `loginctl enable-linger "$USER"`.

The unit starts the managed daemon because `pair` needs its socket.
`--no-daemon` uses a private socket. The service bypasses the interactive fish
wrapper, including its hook setup and sandbox overrides. Review
`~/.codex/config.toml` for the permissions you want remote sessions to use.

`active (exited)` means the start command succeeded. Check the phone for
connectivity. For startup errors, run
`journalctl --user -u codex-remote-control.service -b`. To turn it off, run
`systemctl --user disable --now codex-remote-control.service`. Stopping or
restarting the shared daemon can interrupt other Codex sessions.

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
