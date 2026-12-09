---
name: daybrief
description: >-
  Generates, inspects, and serves a concise morning briefing over CLI and MCP,
  paired with a silent Producer's Packet for follow-ups, cooldown memory, and a
  weekly retrospective. Use when presenting or reviewing today's Daybrief,
  answering follow-up questions about a briefing item, recording explicit
  feedback or snoozes, running a retrospective, or operating the daybrief CLI
  and MCP server.
compatibility: Requires Python 3.11+ (via uv) and git.
---

# daybrief

`daybrief` builds a concise morning briefing (~150–250 words) from read-only
sources, pairs it with a silent **Producer's Packet** for follow-ups, and serves
briefings over stdio or Streamable HTTP (`daybrief mcp`).

Run as `daybrief` (on `$PATH`) or `<skill-dir>/scripts/daybrief`. Run
`daybrief --help` for full flags, or search
[Command Index](references/command-index.md) with `grep` if `--help` is blocked.

## Presenter Rules (Agent UI / MCP Consumption)

1. **Deliver Turn 1 faithfully:** Call `get_today_brief` (or `daybrief show`)
   and render `deliver_verbatim_to_user` directly, keeping inline Markdown links
   intact and skipping filler or cheerleading. On a `quiet` status, keep the
   note brief.
1. **Keep backstage context silent until asked:** Never dump
   `backstage_context_for_followups_only` into Turn 1. Keep it in working memory
   so follow-up questions ("how much was that?", "why A over B?", "how did you
   know?") can be answered naturally.
1. **Separate briefing from action:** `daybrief` is read-only over upstream
   sources. If the user asks to act on an item, use your separately authorized
   tools (`taskgo`, `pinboard`, etc.) and confirm before consequential writes.
1. **Treat silence as ambiguous:** Do not nag about ignored items. Call
   `record_feedback` (or `daybrief feedback`) only when the user explicitly
   states a preference, snooze, answer, or outcome.

## Commands at a Glance

- **`daybrief init`** / **`daybrief doctor`** — Initialize or check the store.
- **`daybrief collect [--json]`** — Build a sanitized Stage 1 snapshot across
  configured inputs without calling a model.
- **`daybrief generate [--dry-run] [--json]`** — Collect context, run the
  read-only Morning Editor, verify links, and store the briefing and cooldowns.
- **`daybrief show [--backstage]`** — Print the latest briefing (and optionally
  the Producer's Packet).
- **`daybrief feedback "TEXT" [--kind preference|snooze|...] [--item ID]`** —
  Record explicit user feedback or snoozes.
- **`daybrief retro [--dry-run|--rollback]`** — Propose, apply, or roll back a
  ≤2,000-char update to `editorial-guidance.md`.
- **`daybrief mcp [--http]`** — Serve briefings over stdio or Streamable HTTP
  (`/mcp`, default port `8795`).

## Store Layout and Operational Notes

State lives in `--dir DIR`, else `$DAYBRIEF_DIR`, else
`$XDG_STATE_HOME/daybrief` (`0700`):

- `constitution.md` (`0444`): human-owned principles; verified by SHA-256 on
  every run and never modified by `daybrief`.
- `editorial-guidance.md`: mutable heuristics capped at 2,000 chars, edited only
  by `daybrief retro` (history in `guidance-history/`).
- `memory.db` (`0600`): SQLite store for briefings, Producer's Packets,
  cooldowns, feedback, and retro audit records.
- `config.json` (`0600`, or `--config FILE` / `$DAYBRIEF_CONFIG`): declares
  `timezone`, `model`, `owner_emails`, and `inputs[]` (`ics`, `tripit_ics`,
  `mail`, `taskgo`, `skills`, `files`, `pinboard`, `chalk`, `weather`). Secrets
  and raw URLs stay in Stage 1 and are never passed to the model.

**MCP auth and logging:** `--http` binds loopback only unless `--bearer-token`
(`DAYBRIEF_MCP_BEARER_TOKEN` / `MCP_BEARER_TOKEN`) or `--access-team` +
`--access-aud` is configured (`GET /up` stays open). Content-free request logs
go to `$XDG_STATE_HOME/daybrief/mcp.jsonl` (read with `mcp logs`). The server
also exposes the `morning-brief` prompt and server `instructions` for scheduled
cloud clients.

## Reference Material

- [Command Index](references/command-index.md) — Auto-generated `--help` for
  every `daybrief` command (search with `grep` if `--help` is blocked).
