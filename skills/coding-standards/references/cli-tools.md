# CLI Design Standard

Follow [clig.dev](https://clig.dev/) as the baseline. This file states only the
**local conventions and overrides** for this repository.

## Command Shapes

Pick the shape that fits the tool's scope:

- **Multi-resource (`kubectl`-style):** `tool verb noun [flags]` (e.g.,
  `tool create user --name=alice`). Keep verbs consistent across resources.
- **Single-domain manager:** `tool verb [instance]` (e.g.,
  `packagename launch com.foo`, `skill doctor`). Compound verbs like
  `reset-permissions` are fine here.
- **Single-action utility:** `tool target [flags]` (e.g.,
  `apk-unzip bundle.zip`).

## House Vocabulary

Use consistent verbs so knowledge transfers across tools:

- **`list` vs. `catalog`:** `list` shows locally installed or active items;
  `catalog` shows obtainable/remote items. Avoid calling locally installed items
  "available". (If both are views of one list, use a single `list` with a state
  column and filter flag.)
- **`doctor` vs. `status`:** `doctor` runs read-only health/drift checks and
  exits non-zero on any `WARN` or `FAIL`; `status` reports progress of a named
  resource. Prefer these over `check`, `verify`, or `validate`.
- **Verb pairs:** `create`/`delete` (author/destroy), `add`/`remove` with `rm`
  alias (set membership), `install`/`uninstall` (packages), `set` (single-slot
  replacement).

## `doctor` Output and Color

Format `doctor` findings with uniform 4-letter ASCII tags so output aligns and
stays greppable without color:

```text
[PASS]  Workspace: Git repository
[WARN]  Low disk space: 3.2G available at ANDROID_HOME
[FAIL]  Required Skills: environment and disk disagree (1 missing)
```

- Never rely on glyphs (`✓`/`✗`) alone to convey status.
- Layer color using raw SGR codes only (`[PASS]` 32 green, `[INFO]` 36 cyan,
  `[WARN]` 33 yellow, `[FAIL]` 31 red), without changing tag width or padding.
- Follow this color precedence: `NO_COLOR` set → always off; `FORCE_COLOR`
  non-empty and not `0` → always on; otherwise only on a TTY.
- Place remediation notes directly under the finding they fix, not in a trailing
  summary block.

## Exit Codes

- `0`: Success, explicit help (`--help`/`-h`), or a long-running server stopping
  cleanly on `SIGINT`/`SIGTERM`.
- `1`: General or usage error (for `grep`-style search commands: `1` = no
  matches, `2` = error).
- `127`: Required external command missing.
- `130` / `143`: `SIGINT` / `SIGTERM` for non-server tools (write one guarded
  `\n` to `stderr`, no traceback; a unified `130` handler is fine).

## Output, `--output`, and `stdin`

- **State changes:** Print one concise line per change to `stderr` (unless it is
  the requested `stdout` data).
- **Progress:** Single updating `\r` line on a TTY; periodic plain log lines
  when piped.
- **`--output` / `-o`:** Support both on any tool that creates a file or
  directory. Create missing paths; never delete a caller's output directory on
  success (only clean up tool-created temp dirs on failure).
- **Explicit `-` for `stdin`:** Prefer an explicit `-` argument over relying
  solely on TTY detection so non-interactive/CI runs do not hang waiting for
  EOF.

## Environment Variables

- **Prefixes:** `AGENT_*` is shared across tools (`AGENT_OFFLINE`,
  `AGENT_SESSION_DIR`, `AGENT_SESSION_ID`); `<TOOL>_*` belongs to one tool.
  Agent-set IDs (`CLAUDE_CODE_SESSION_ID`, `CODEX_SESSION_ID`,
  `ANTIGRAVITY_CONVERSATION_ID`) are read-only.
- **Precedence:** Flag > environment variable > default.
- **Format:** Space-separated names, colon-separated paths, and booleans where
  `1`/`true`/`yes`/`on` (case-insensitive) mean true and anything else
  (including `0` and empty) means false.
- **Context vs. target:** Env vars describe environment context, not command
  targets (`AGENT_SESSION_DIR` only applies when `--scope session` is passed).
  Pair inherited session variables with a session ID so nested agents do not
  inherit them by mistake.

## Help Text and Error Style

- **Help text:** Follow GNU coreutils layout (Usage with CAPS placeholders,
  one-line summary, Arguments, Options, 2–3 practical Examples, optional notes).
  Omit dependency lists, internal implementation details, `--version`, and
  public support URLs.
- **Errors:** Write `program: description` (or `program subcmd: description`) to
  `stderr`. Be specific—naming the failing URL, path, command, or env var helps
  callers diagnose issues.

## Caching and Offline Mode

Network tools must distinguish "no response" from HTTP errors. Tools driven by
agents or CI must honor `AGENT_OFFLINE=1`, and caching tools store data under
`<TOOL>_CACHE_DIR` or `${XDG_CACHE_HOME:-$HOME/.cache}/<tool>`. See
[Caching and Offline Mode](caching.md).

## Script Self-Containment and Sibling Files

Default to **one executable file per tool** (stdlib only where practical).
Splitting a helper creates a second `uv` environment and breaks copies/moves.

Split into a separate file in `scripts/` (never `libexec/`) only when a
subcommand needs a materially heavier dependency stack (such as an MCP SDK or
web framework), or is a reusable standalone CLI with its own tests and docs. If
it is an internal helper rather than a user command, list its bare name in
`permissions/unsafe`.

When a sibling file is unavoidable:

- Resolve it from `Path(__file__).resolve()` (or `BASH_SOURCE[0]` + symlink
  resolution + `pwd -P` in Bash) and a sentinel file (`SKILL.md`), never fixed
  `..` counts.
- Support an override env var (e.g., `<TOOL>_SKILL_DIR`) for copied or
  hardlinked installs, and name it in the error message if resolution fails.
- Test symlinked entrypoints, symlinked parent dirs, moved files, and copies.

**Dependencies:** Start with the standard library—do not add packages for
`argparse`, `dataclasses`, `urllib.request`, or raw SGR color. Add a third-party
package only when it replaces substantial or error-prone code; pin exact
versions (`==`) in PEP 723 metadata and lazy-import leaf packages inside the
subcommand that uses them.
