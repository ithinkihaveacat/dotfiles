# Shell Script Quality

Interface rules (command structure, help layout, error style, exit codes) live
in [CLI Design](cli-tools.md). This guide covers shell-specific rules and traps.

## Formatting and Linting

Run `shell-format` on every new or edited POSIX/Bash script (`shfmt -w -i 2 -ci`
plus `shellcheck`) and Fish script (`fish_indent`). Fix all `shellcheck`
warnings, or silence genuine exceptions inline with
`# shellcheck disable=SCxxxx`.

## Compatibility and Bash Versions

Target standard utilities found on recent macOS and Debian stable, and **Bash
3.2** (macOS default) for short and general-purpose scripts.

If a complex script benefits clearly from Bash 4 features (such as `declare -A`
or `readarray`), add a version guard at the top and avoid Bash 5-only or obscure
expansions:

```bash
if ((BASH_VERSINFO[0] < 4)); then
  echo "$(basename "$0"): requires bash 4.0 or higher (found ${BASH_VERSION})" >&2
  exit 1
fi
```

## Avoid Piping into `grep -q` Under `pipefail`

Prefer Bash built-ins (`[[ ... ]]`, globs, `=~`, parameter expansion) over
external pipelines for simple checks. **Never pipe output into `grep -q`** under
`set -euo pipefail`:

- `grep -q` exits on its first match. If the writer is still writing (>64 KiB
  pipe buffer), it receives `EPIPE` and `pipefail` fails the check
  intermittently (often passing locally and failing in CI).
- Capture output first (`out=$(cmd)`), then test with
  `[[ "$out" == *"$text"* ]]` or a here-string (`grep -qx 'line' <<<"$out"`).
- Always quote `"$text"` on the right side of `[[ ... == *"$text"* ]]` so `*`,
  `?`, and `[...]` match literally instead of as globs.
- Remember that a here-string adds a trailing newline, so `grep -v` on empty
  output still sees one empty line; check `[[ -n "$out" ]]` first.

## Help, Errors, and Dependencies

- **Help function:** Name it `usage()` (not `help()`, which shadows the Bash
  builtin). Check `--help` / `-h` before other validation, use
  `$(basename "$0")` in the heredoc, and put script docs in `usage()` rather
  than top-of-file comment blocks.
- **Error messages:** Write `$(basename "$0"): description` (or
  `$(basename "$0") <subcmd>: description`) to `stderr`.
- **Missing required arguments:** Simple (non-subcommand) tools should print a
  short usage line, one example, and `Try '<tool> --help' for more information.`
  to `stderr`, then exit `1`. Tools with valid zero-argument defaults or
  subcommand managers are exempt.
- **Dependency checks:** Check non-trivial external tools with a `require()`
  helper that writes `$(basename "$0"): <cmd> not found` to `stderr` and exits
  `127` (omit OS-specific install commands).

## Network Calls and Caching Under `set -euo pipefail`

See [Caching and Offline Mode](caching.md) for the full contract. Three Bash
traps are worth calling out directly:

- **Capture `curl` status explicitly:** A bare `resp=$(curl -s "$url")` aborts
  silently under `set -e` before your error handler runs. Capture status:
  `status=0; code=$(curl -sS -o "$out" -w '%{http_code}' "$url" 2>/dev/null) || status=$?`.
- **Distinguish no response from HTTP errors:** Check `-w '%{http_code}'` (`000`
  means nothing was received) rather than relying only on `curl -f`.
- **Never fail on a read-only cache:** Guard `mkdir`, `cp`, and `mv` writes to
  the cache directory (`2>/dev/null`) and continue if the cache is unwritable.

## Large Inputs with `jq`

Do not pass large strings or file contents via `jq --arg` (hits `ARG_MAX`). Use
`jq --rawfile key "$file"` for files, `jq -Rs` for `stdin`, or pipe a shell
variable via builtin `printf '%s' "$var" | jq -Rs` (which bypasses `exec()`
argument limits).
