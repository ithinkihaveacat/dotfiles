---
name: agent-config
description: >-
  Configures and inspects coding agents (Claude Code, Codex, OpenCode,
  Antigravity): managing workspace, session, and default skills (skill),
  command and directory allowlists and permissions/unsafe files (permission),
  MCP servers and request logs (mcp), Andon defect alerts and plugins (andon),
  and agent CLIs (agent). Use when setting up, auditing, or changing agent
  skills, permissions, MCP servers, CLIs, or Andon alerts.
compatibility: >-
  Requires git and python3. Optional: uv, claude, codex, agy, or opencode.
---

# Agent Config

This skill manages what coding agents see, what they may run, and how they
report defects. All five tools are on `$PATH` (or under `<skill-dir>/scripts/`).

Run `<tool> --help` for full flags and subcommands. If your environment blocks
running `--help`, search [Command Index](references/command-index.md) with
`grep` instead of loading the whole file.

## Tools at a Glance

- **`skill`** — Manages user, workspace, and per-session skills, bundles, and
  the skills MCP server (`skill-mcp`).
  `skill [--scope user|workspace|session] [--offline] add|remove|list|update|clean|doctor|catalog|info|resolve|bundle|mcp`
- **`permission`** — Manages command and directory allow/ask/deny rules across
  Claude Code, Codex, Antigravity, and Jetski.
  `permission [--agent NAME] apply|list|doctor|clean | cmd add|remove|list | path add|remove|list`
- **`mcp`** — Lists, adds, removes, and checks MCP servers across Claude Code,
  Codex, OpenCode, and Antigravity, and reads MCP request logs.
  `mcp [--agent NAME] [--scope user|workspace] list|add|remove|doctor | logs [--summary|--serve]`
- **`andon`** — Records and triages defects that agents report in their own
  instructions, skills, rules, and tools.
  `andon list|prompt|resolve|level|doctor|mcp`
- **`agent`** — Installs, updates, signs in, and checks coding agent CLIs and
  `browse`. `agent list|install|update|login|doctor`

## Managing Skills (`skill`)

### Scopes

- **`user` (baseline defaults — symlinks):** Links skills into
  `~/.claude/skills`, `~/.agents/skills`, and `~/.gemini/config/skills`.
  Defaults live in `etc/skill/defaults` (plus optional
  `~/.config/skill/defaults`) and are reconciled by `install.sh`.
- **`workspace` (default, persistent — copies):** Copies skills into
  `.agents/skills/` and `.claude/skills/` with `metadata.source` in `SKILL.md`
  frontmatter, and adds a managed block to `.git/info/exclude` so `git status`
  stays clean.
- **`session` (ephemeral — copies):** Installs into the active conversation
  directory without touching the repo or user scope.
  - **Claude Code** (via the `claude` wrapper): copies under
    `$AGENT_SESSION_DIR/.claude/skills`; available in the same turn. Nested
    agents (`claude -p`, `codex exec`) and resumed/unbound sessions have no
    session directory.
  - **Antigravity and Jetski:** copies under
    `<artifactDir>/.agents/skills/<name>/` (pass `-C <artifactDir>` if needed).
    Read the copied `SKILL.md` to use it in the current turn; the harness
    injects it on the next turn.
  - **OpenCode and Codex:** No CLI session scope. Use the harness's built-in
    loader or run `skill resolve NAME` and read `SKILL.md` directly—do not add
    workspace or user links just to work around missing session support.

### Choosing and Installing Skills

`skill` is deterministic and never calls a model. To find skills for a project
or task:

1. Run `skill --offline catalog --json` (NDJSON with descriptions, origins, and
   counts of `scripts`, `references`, and `tests`; omit `--offline` to refresh
   remote frontmatter).
1. Install with `skill add <names>` (persistent workspace) or
   `skill --scope session add <names>` (temporary; pipe a list with `-`).
   Session adds skip skills already active from the same source.

Ask the user before installing when the choice or scope is ambiguous; proceed
directly when the user already named the skills or you are loading a temporary
session skill.

## Managing Permissions (`permission`)

`permission` translates clean command patterns (such as `"git show"`) into each
agent's native config: `.claude/settings.local.json` (Claude Code, workspace),
`.codex/rules/permission.rules` (Codex, workspace), and
`~/.gemini/*/settings.json` / `~/.gemini/config/config.json` (Antigravity and
Jetski, user-wide).

- **`permission apply` and `permissions/unsafe`:** `apply` pre-approves every
  executable in installed skills' `scripts/` directories **except** entries in
  that skill's `permissions/unsafe` file (one pattern per line, `#` comments). A
  bare script name stays unapproved (prompts normally); a `script subcommand`
  line allows the script but guards that subcommand with an `ask` rule.
- **Self-protection:** `permission`'s own mutating subcommands (`cmd add/rm`,
  `path add/rm`, `clean`) are in `permissions/unsafe` so an agent cannot widen
  its own allowlist unprompted.
- **Codex caveat:** In Codex, an `allow` rule runs the command **outside the
  sandbox without prompting** (stronger than Claude Code or Antigravity). Rules
  match token prefixes only—shell operators, redirections, and absolute paths
  are not matched—and Codex loads project rules only after the workspace is
  trusted.

## Managing MCP Servers (`mcp`)

- **Scopes:** `add` and `remove` default to `user`; `list` and `doctor` check
  both `user` and `workspace`. Antigravity workspace servers live in
  `.agents/mcp_config.json` (excluded via `.git/info/exclude`). Codex has no
  workspace scope (`codex mcp` always writes `~/.codex/config.toml`).
- **Secrets and OAuth:** `add` writes `--env` and `--header` values verbatim, so
  pass secret references (such as OpenCode's `{env:NAME}`) rather than literals.
  OAuth servers still need each agent's own login command (`/mcp`,
  `codex mcp login`, `opencode mcp auth`).
- **Safety:** `mcp add`, `mcp remove`, and `mcp logs --serve` are in
  `permissions/unsafe`; reading `mcp logs` stays pre-approved.

## Agent CLIs (`agent`) and Andon (`andon`)

- **`agent`:** Installs and updates agent binaries (`claude`, `codex`,
  `opencode`, `agy`, `browse`). Configuration is handled by
  `install.sh --only agents`, not by `agent`. `agent doctor` flags stale running
  processes grouped by systemd unit and leaves restarts to the owner (restarting
  a Remote Control service ends active sessions). `agent update` and a
  workstation `install.sh` run end with the same check. `agent login` checks
  that the sign-in worked, then, where an overlay provides `agent-service`,
  restarts that agent's service if it has failed or is waiting to retry.
- **`andon`:** Every harness shares one store at
  `${XDG_STATE_HOME:-~/.local/state}/andon`. Triage with `andon list`,
  `andon prompt <id>`, and `andon resolve <id> --all-matching --note "..."`.
  `andon resolve` requires a passing `attest` receipt against
  [Andon fix rubric](rubrics/andon-fix.md) matching the live working tree
  (`--repo` / `--nonce`), with `--force` for explicit human override.
  `andon doctor` checks the store itself, not open alerts. Each session locks
  its trigger level (`$ANDON_LEVEL` > `config.json` > `3`).

## Reference Material

Load only when needed:

- [Command Index](references/command-index.md) — Auto-generated `--help` for
  `skill`, `permission`, `mcp`, `andon`, and `agent` (search with `grep` if
  `--help` is blocked).
- [The agent-config model](references/model.md) — Scopes, link provenance,
  defaults, `doctor` checks, and launcher support for per-session skills.
- [MCP request logs](references/mcp-logs.md) — JSONL log format written by this
  repo's MCP servers and read by `mcp logs`.
- [Andon MCP](references/andon-mcp.md) — `andon mcp` client setup, tools, and
  attribution boundaries.
- [Andon fix rubric](rubrics/andon-fix.md) — Read-only review rubric served by
  `attest` before resolving an Andon alert.
- [Andon plugins](plugins/andon/README.md) — Design and install guides for
  Claude Code, [OpenCode](plugins/andon/opencode/README.md), and
  [ChatGPT desktop / Codex](plugins/andon/chatgpt/README.md).
