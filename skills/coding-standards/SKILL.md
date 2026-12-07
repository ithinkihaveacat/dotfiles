---
name: coding-standards
description: >-
  Repository coding standards, linters, formatters, CLI design rules, HTTP
  caching guidelines, and git commit conventions (Conventional Commits).
  Includes scripts for formatting Python, shell, Markdown, Kotlin, JSON, and
  XML. Use when writing, reviewing, formatting, or linting code, designing CLIs,
  adding caching or offline modes, or writing commit messages.
compatibility: >-
  Requires uv (runs pinned ruff, shfmt, shellcheck, and mdformat via uv run
  --script), plus jq, xmllint, or java for JSON, XML, and Kotlin formatters.
---

# Coding Standards

Use these formatters and reference guides when writing or reviewing code in this
repository.

## Formatting Scripts

Scripts live in `<skill-dir>/scripts/<tool>` (symlinked onto `$PATH`). Always
prefer these scripts over calling raw tools directly so repository rules stay
consistent.

All formatters accept `--check`, scan directory arguments recursively, format
multiple files in place, and read `stdin` / write `stdout` when given no paths
(except `command-index-format`, which takes `--all` instead of `stdin`). In
sandboxes where `~/.cache/uv` is read-only, set `UV_CACHE_DIR` to a writable
scratch directory before running `uv`-backed formatters.

- **`python-format`** — Formats and lints Python with `ruff`.
- **`shell-format`** — Formats and lints POSIX/Bash with `shfmt` and
  `shellcheck`, and Fish (`.fish` or `fish` shebang) with `fish_indent`.
- **`markdown-format`** — Formats Markdown with `mdformat` (GFM + frontmatter).
  Keep repository Markdown Unicode-only (`→`, `≤`, `×`, code spans)—never use
  `$...$` or `$$...$$` LaTeX math, which `mdformat` escapes.
- **`command-index-format`** — Refreshes generated `--help` blocks in Markdown
  files (`--check`, `--all`).
- **`kotlin-format`** — Formats Kotlin with `ktfmt` (kotlinlang style; supports
  `AGENT_OFFLINE=1` when cached).
- **`json-format`** — Formats JSON with `jq`.
- **`xml-format`** — Formats XML with `xmllint` (repo-local `AGENTS.md` XML
  layout rules take precedence where specified).

## Reference Guides

Load only the guide that matches your task:

- [Python Standards](references/python.md) — `uv run --script` PEP 723 layout,
  naming, `argparse`, stdlib data modeling, signal/pipe exit codes, and optional
  plugin pattern.
- [Shell Standards](references/shell.md) — Bash 3.2 compatibility, `grep -q`
  `pipefail` hazard, `usage()` and `require()`, `curl` error handling, and large
  `jq` inputs.
- [CLI Design](references/cli-tools.md) — Local delta on `clig.dev`: command
  shapes, house vocabulary, `doctor` output, exit codes, env vars, help style,
  and single-file script self-containment.
- [Markdown Standards](references/markdown.md) — GFM rules, frontmatter
  wrapping, and heading conventions.
- [Caching and Offline Mode](references/caching.md) — `$XDG_CACHE_HOME` layout,
  `AGENT_OFFLINE=1`, and cache-age reporting.
- [Long-Running Servers](references/servers.md) — Bounded content-free request
  logs and consistency across MCP servers.
- [Git Operations](references/git.md) — Conventional Commits syntax (subject ≤50
  chars, body wrapped at 72 chars) and commit hygiene.
- [Web Guidelines](references/web.md) — Client-side state, deep-linking, scroll
  restoration, and navigation.
