---
name: pinboard
description: >-
  Searches and edits a Pinboard (pinboard.in) bookmark account through a local
  Git mirror: full-text search over titles, notes, tags and URLs, tag counts,
  adding, updating and deleting bookmarks through the API, version history and
  restoring deleted bookmarks. Use when finding, saving, tagging, deleting or
  recovering bookmarks, or when syncing or checking the Pinboard mirror.
compatibility: Requires Python 3.11+ (via uv), git, and a Pinboard API token.
---

# pinboard

`pinboard` keeps a local Git mirror of a Pinboard account (`~/.pinboard`, or
`PINBOARD_REPO` / `--repo DIR` before the subcommand), reads from the mirror,
and writes through the Pinboard v1 API (`PINBOARD_API_TOKEN=USER:HEX`). Pinboard
stays authoritative: writes go to the API first, read back via `posts/get`, and
then commit to the mirror.

Run as `pinboard` (on `$PATH`) or `<skill-dir>/scripts/pinboard`. Run
`pinboard --help` for full flags, or search
[Command Index](references/command-index.md) with `grep` if `--help` is blocked.

## Commands at a Glance

### Reading (Offline, Mirror-Only)

Reads never call the API and report when the mirror last synced (`stderr` or
`mirror.synced` with `--json`):

- **`pinboard search [--tag TAG] [--limit N] [--cursor C] [--json] TERMS...`** —
  Case-insensitive AND match across title, notes, tags, and URL (exits `1` on no
  match, `2` on error).
- **`pinboard get URL`** — One bookmark with full notes.
- **`pinboard tags`** — Tag counts, most used first.
- **`pinboard history URL`** — Mirror version history for one URL.
- **`pinboard doctor`** — Checks token, clone, files, and `origin` freshness
  without calling the Pinboard API.

### Writing and Syncing (API + Mirror)

Most mutating commands accept `--dry-run`:

- **`pinboard add URL --title "..." [--tags "..."] [--public]`** — Private by
  default; never overwrites an existing URL.
- **`pinboard update URL [--tags "..."] [--add-tag T] [--remove-tag T]`** —
  Updates given fields while keeping the original date.
- **`pinboard delete [--yes] URL`** — Deletes from Pinboard and the mirror
  (prompts unless `--yes`).
- **`pinboard restore [--title "..."] URL`** — Re-adds the last mirrored version
  of a deleted bookmark with its original date.
- **`pinboard suggest URL`** — Fetches live tag suggestions.
- **`pinboard sync [--force]`** — Checks `posts/update` and fetches `posts/all`
  only if Pinboard changed (gated to once per 5 minutes).

### Auditing and Domain Tags (Resumable)

State for long-running passes lives under `~/.local/state/pinboard/`, not in the
mirror:

- **`pinboard audit plan|check|apply|status|verify|bump`** — Checks bookmarks
  for link rot and writes private `.status:*` (`ok`, `moved`, `changed`, `dead`,
  `blocked`) and `.checked:YYYY` tags.
- **`pinboard audit fallbacks check|apply|status|verify`** — Finds archived or
  subscriber copies for `dead`/`blocked`/`changed` links and writes `.alt:*`
  tags (`.alt:wayback`, `.alt:archive-today`, `.alt:subscription`). Subscription
  header files (`0600`, outside repos) are configured in
  `~/.local/state/pinboard/fallbacks.json` or via `--subscription DOMAIN=FILE`.
- **`pinboard domain-tags plan|apply|status|verify`** — Assigns consistent
  registrable-domain tags (≥5 bookmarks, using a pinned Public Suffix List).

## Safety, Rate Limits, and Offline Mode

- **Deletion guard:** `sync` refuses an empty/malformed `posts/all` or more than
  10 deletions unless `--force` is passed (confirming deletions with `posts/get`
  first).
- **Rate limits and retries:** The client paces calls (3 s), respects the
  5-minute `posts/all` gate, backs off on HTTP 429, and never re-sends a write
  whose response was lost without re-reading first.
- **Git safety:** Writes refuse a dirty clone and never force-push.
- **Offline (`AGENT_OFFLINE=1`):** Refuses API calls; reads, `history`, and
  `doctor` continue to work.

## MCP Server

`pinboard mcp` serves the mirror over stdio or Streamable HTTP (`--http`,
`/mcp`):

- Shares the mirror lock with the CLI; reads never call the API, and bookmarks
  expose `private` (inverse of Pinboard's `shared`).
- `--http` auto-syncs when stale (`--sync-every`, default 24 h) and binds
  loopback unless `--access-team` and `--access-aud` are set (`GET /up` stays
  open). Stdio never auto-syncs.
- Request logs go to `~/.local/state/pinboard/mcp.jsonl` (read with `mcp logs`).
  `scripts/pinboard-mcp` is not pre-approved by `permission apply`; copies
  outside the skill tree need `PINBOARD_SKILL_DIR`.

## Reference Material

- [Command Index](references/command-index.md) — Auto-generated `--help` for
  every `pinboard` command (search with `grep` if `--help` is blocked).
