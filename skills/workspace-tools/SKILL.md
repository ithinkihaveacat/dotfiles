---
name: workspace-tools
description: >-
  Sets up per-workspace Node.js, Ruby, and Python environments (runtime versions
  and local packages via direnv .envrc blocks), manages .envrc variables, and
  installs git hook profiles without dirtying version control. Use when a
  project needs a specific runtime or local CLI tool, local results differ from
  CI, a project command is missing, or when managing git hooks or .envrc blocks.
compatibility: >-
  Requires git. Optional: python3, uv, direnv.
---

# Workspace Tools

This skill manages per-workspace runtimes, `.envrc` blocks, and git hooks
without version control seeing them. All tools are on `$PATH` (or under
`<skill-dir>/scripts/<tool>`, never `<skill-dir>/bin/`).

Run `<tool> --help` for full flags and subcommands. If your environment blocks
running `--help`, search [Command Index](references/command-index.md) with
`grep` instead of loading the whole file.

## Tools at a Glance

- **`hook`** — Manages `.git/hooks/` trampolines and profiles.
  `hook [-C DIR] apply|add|remove|list|catalog|doctor|clean`
- **`envrc`** — Single write path for marker-delimited `.envrc` blocks and
  variables. `envrc create|delete|show|list | set|unset|get | migrate skills`
- **`node-install`** — Installs per-user Node.js binaries under
  `$NODE_VERSIONS`. `node-install [--installed|--default] [VERSION]`
- **`ruby-install`** — Builds per-user Ruby versions under `$RUBY_VERSIONS`.
  `ruby-install VERSION`
- **`python-install`** — Checks that `uv` is installed (`uv` manages Python
  versions directly). `python-install`

## Core Rules

- **Run project commands through direnv:** Agent shells rarely run direnv on
  `cd`, so commands see the system runtime unless you run
  `direnv exec . <command>` (confirm with `direnv exec . node --version`, etc.).
- **Keep packages and CLI tools workspace-local:** Install project tools into
  the workspace environment (`.direnv/ruby`, `.venv`, `node_modules/.bin`, or
  `direnv exec . npx <pkg>@<version>`), never user-wide or system-wide
  (`npm -g`, `gem --user-install`, `pip --user`, `uv tool install`) unless the
  user asks.
- **Do not edit repo manifests unasked:** Match the version pinned by the
  project or CI. Suggest adding a version file or dependency entry rather than
  editing `package.json`, `Gemfile`, or `pyproject.toml` unasked.
- **Do not silently fall back on setup failure:** If a prerequisite (such as
  `ruby-build` or `uv`) is missing or a runtime build fails, report what failed
  instead of falling back to the system runtime or a user-wide install.

## Language Environments

Each typed `.envrc` block activates a runtime and a workspace-local package
layout, replaces any existing block of that type, and runs `direnv allow`:

| Command                 | Runtime        | Workspace packages & tools                                          |
| :---------------------- | :------------- | :------------------------------------------------------------------ |
| `envrc create node 22`  | `use node 22`  | `layout node`: `node_modules/.bin` on `PATH`                        |
| `envrc create ruby 3.4` | `use ruby 3.4` | `layout ruby`: gems in `.direnv/ruby` (`GEM_HOME`), `bin` on `PATH` |
| `envrc create uv`       | `uv`-managed   | `layout uv`: activates workspace `.venv`                            |

Reinstall dependencies after switching runtime versions so native modules
rebuild for the new runtime.

### Runtime and Installer Gotchas

- **`node-install`:** Exits non-zero if that exact version is already installed;
  check `node-install --installed` first. `node-install --default <ver>` always
  succeeds and sets the per-user default (`~/.local/share/node/default`).
- **`ruby-install`:** Compiles from source (10+ minutes on small machines) and
  is declared unsafe (always prompts). Run with a long timeout or in the
  background—a timeout is not a build failure. Set `TMPDIR` to disk on hosts
  with a small `/tmp` tmpfs. Needs a current `ruby-build` and build deps
  (`install.sh --with ruby`); never install the distro's `ruby-build` package,
  which is too old. Rebuild if Ruby hits a library load error after an OpenSSL
  upgrade.
- **`uv run --script` cache misses:** If a PEP 723 script misses cached
  dependencies in an offline or read-only sandbox, run
  `uv sync --script <script>` or `install.sh --apply --only uv` (online, without
  `--force`; set `UV_CACHE_DIR` to a writable scratch directory if `~/.cache/uv`
  is read-only) instead of editing the script's shebang.

## Git Hooks (`hook`) and `.envrc` (`envrc`)

- **Hook profiles (`AGENT_REQUIRED_HOOKS`, default `agent`):**
  - `agent` (`commit-msg`): wraps body prose to 72 chars, strips attribution
    trailers, enforces Conventional Commits.
  - `markdown` (`pre-commit`): runs `markdown-format --check` on staged files.
  - `node` (`pre-commit`): formats staged TypeScript/Markdown with Prettier.
  - `gerrit` (`commit-msg`): installs the Gerrit `Change-Id` hook.
- **External sub-hooks:** `hook add --external HOOK:KEY SOURCE` (e.g.,
  `pre-push:90-check`; two-digit prefix orders it after `00-legacy`). `apply`
  and `clean` leave external hooks untouched.
- **`.envrc` blocks and variables:** `envrc set VAR VALUE` writes single-quoted
  literals (never evaluated as shell syntax) and `envrc get VAR` reads
  statically. `envrc create block NAME` reads arbitrary `stdin` and is declared
  unsafe (always prompts). Migrate legacy `skills` blocks with
  `envrc migrate skills` (`--dry-run` first).

## Reference Material

- [Command Index](references/command-index.md) — Auto-generated `--help` for
  `hook`, `envrc`, and the runtime installers (search with `grep` if `--help` is
  blocked).
