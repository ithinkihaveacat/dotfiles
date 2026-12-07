# Python Development

## Formatting, Linting, and Version

Format and lint every new or changed Python file with `python-format` (which
runs pinned `ruff` via `uv run --script`). Target **Python 3.11+** unless a
specific compatibility constraint requires older Python.

## Standalone Executable Scripts

For standalone executable scripts in `bin/` or skill `scripts/`, use `uv` with
inline PEP 723 metadata instead of a bare `python3` shebang or a shell wrapper
around `uvx`:

```python
#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "ruff==0.16.0",
# ]
# ///
```

- **Why `uv run --script` over `uvx`:** `uvx` writes under
  `$XDG_DATA_HOME/uv/tools` (or hits the network with `--isolated`), which fails
  in read-only or offline sandboxes. `uv run --script` caches environments under
  `$XDG_CACHE_HOME/uv/environments-v2/` and works offline once synced.

- **Naming:** Omit `.py` and use dashes, not underscores (for example,
  `clip-index`, not `clip_index.py`). Applies to new or heavily reworked CLI
  entrypoints; keep existing names, caller-requested names, and external project
  or scratch conventions as they are.

- **Importing script deps in tests:** `uv python find --script` returns the
  script's virtualenv only after it exists. Sync first when a script declares
  dependencies:

  ```bash
  PY=$(uv sync -q --script "$BIN" </dev/null && uv python find --script "$BIN")
  ```

- **Bytecode caching:** Do not add `PYTHONDONTWRITEBYTECODE=1` to shebangs.
  Bytecode is cached outside working trees via `PYTHONPYCACHEPREFIX` and
  pre-compiled via `UV_COMPILE_BYTECODE=1`.

- **Sandbox issues:** If `uv` fails due to cache or network restrictions, fix
  the environment (for example, `install.sh --only uv --force` while online)
  rather than changing the script's shebang.

This section applies to standalone executable entrypoints, not ordinary Python
modules or packages. For dependency and single-file rules, see
[CLI Design](cli-tools.md#script-self-containment-and-sibling-files).

## CLI Parsing and Data Modeling

- **Use `argparse`** (or minimal `sys.argv` checks for trivial 1–2 argument
  tools). Avoid `typer` or `rich` wrappers that emit Unicode box panels or
  non-standard help formatting.
- **Prefer stdlib types over Pydantic** for standalone CLI tools:
  `@dataclass(slots=True, frozen=True)` for immutable records, `enum.StrEnum`
  for closed states/modes, and `typing.TypedDict` (`Required`/`NotRequired`) for
  JSON/API wire payloads.

## Signals, Broken Pipes, and Cleanup

Exit cleanly without CPython tracebacks:

- **`SIGINT` / `SIGTERM`:** Write a single guarded `\n` to `stderr` and exit
  `130` (convert `SIGTERM` to clean teardown whenever a script spawns
  subprocesses, uses threads/asyncio, holds locks, or modifies device state).
- **`BrokenPipeError`:** Redirect `stdout` to `/dev/null` (via `os.dup2`) so
  interpreter shutdown does not raise a second error, and exit `141`.
- **Long-running servers:** Exit `0` without a newline on `SIGINT`/`SIGTERM`,
  finishing or aborting in-flight work within a bounded time.
- **Subprocesses and threads:** Terminate and reap `subprocess.Popen` children
  in `finally`/`atexit` (guard `proc.kill()` against `ProcessLookupError`).
  Avoid `daemon=True` for threads that need clean teardown; signal a stop
  `Event` and `join()` them.

## Extensibility and Plugins (Optional Convention)

When a multi-plugin dotfiles tool needs Python extensibility (like `skill`,
`context`, or `permission`), follow the repo's shared plugin layout:

- Load plugins alphabetically from `~/.config/<tool-name>/plugins/*.py` (use
  numeric prefixes such as `10_`, `20_` to control order).
- Expose a `PluginAPI` class and call each plugin's top-level `register(api)`.
- Keep `register(api)` fast and side-effect-free (no network, subprocesses, or
  disk writes), and state this in `--plugin-template` output.
- Provide `--plugin-template` to print a starter plugin, and print full
  tracebacks on load errors when `<TOOL_NAME>_DEBUG=1` is set.
