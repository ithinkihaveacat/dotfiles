---
name: daybrief
description: >-
  Generates, inspects, and serves a context-aware morning briefing over CLI and
  MCP, backed by read-only personal context snapshots, a silent Producer's
  Packet for conversational follow-ups, operational cooldown memory, and a
  separate size-bounded weekly retrospective. Use when presenting or reviewing
  today's Daybrief morning briefing, answering follow-up questions about a
  briefing item, recording explicit briefing feedback or answers, running a
  retrospective, or operating the daybrief CLI and MCP server.
compatibility: Requires Python 3.11+ (via uv) and git.
---

# daybrief

`daybrief` produces a concise morning briefing (~150–250 words) from read-only
personal and external sources, pairs it with a silent ~10–15× **Producer's
Packet** for conversational follow-ups, and serves stored briefings over stdio
or Streamable HTTP (`daybrief mcp`).

Run it as `daybrief` when `bin/` is on `PATH`, otherwise as
`<skill-dir>/scripts/daybrief`.

## Presenter Rules (Consuming `daybrief` in an Agent UI)

When presenting a morning briefing or assisting in a Daybrief conversation:

1. **Deliver Turn 1 faithfully.** Call `get_today_brief` (or `daybrief show`)
   and render `deliver_verbatim_to_user` directly—preserving any inline Markdown
   links verbatim—without generic assistant cheerleading, extra bullet padding,
   or obligation framing. When `status` is `quiet`, deliver the short quiet-day
   note as-is (or stay brief).
1. **Keep backstage context silent until asked.** Never dump
   `backstage_context_for_followups_only` into the initial message. Hold its
   paraphrased item dossiers, `why_generated_and_provenance`, figures, URLs,
   rejected alternatives, assumptions, and `checked_and_omitted` notes in
   working memory so follow-ups ("how much was that?", "why Option A over B?",
   "how did you know that?", "anything good on Chalk today?") can be answered
   immediately in natural prose.
1. **Separate briefing from execution.** `daybrief` is strictly read-only over
   authoritative sources. When the user asks to act on an item ("let's start on
   the third one"), combine the Producer's Packet context with your separately
   authorised tools or MCP connectors (such as `taskgo` or `pinboard`), and
   obtain explicit user confirmation before any consequential external action or
   source write. Clarify genuinely ambiguous replies before acting.
1. **Treat silence as ambiguous.** Do not nag about ignored suggestions or treat
   past briefings as an unread backlog. Call `record_feedback` (or
   `daybrief feedback`) only when the user explicitly answers a question, states
   a preference, snoozes an item, or reports an outcome.

## Setup and Store Layout

State lives in `--dir DIR`, else `$DAYBRIEF_DIR`, else
`$XDG_STATE_HOME/daybrief` (`~/.local/state/daybrief`, mode `0700`):

- `constitution.md`: human-owned principles (`0444`). Runtime commands verify
  its SHA-256 before and after execution and never modify it.
- `editorial-guidance.md`: mutable selection and tone heuristics, capped at
  2,000 characters and updated only by `daybrief retro` (with full history in
  `guidance-history/`).
- `memory.db`: SQLite store holding generated briefings, Producer's Packets,
  item cooldowns and source-state hashes, explicit feedback, and retrospective
  audit records (`0600`).
- `config.json`: unified input manifest (`0600`, or `--config FILE` /
  `$DAYBRIEF_CONFIG`). Each entry in `"inputs": [...]` pairs a small mechanical
  adapter (`kind`: `ics`, `tripit_ics`, `mail`, `taskgo`, `skills`, `files`,
  `pinboard`, `chalk`, or `weather`) with a plain-English `"description"` passed
  to Stage 2 while keeping `url`, `path`, `headers`, and `token_env` strictly
  inside Stage 1.

Initialize a new store with:

```bash
daybrief init
daybrief doctor
```

Example `config.json` (`chmod 0600`):

```json
{
  "timezone": "Europe/London",
  "model": "gemini-4-hydrogen",
  "owner_emails": ["owner@example.test"],
  "inputs": [
    {
      "id": "personal-cal",
      "kind": "ics",
      "label": "Personal",
      "url": "https://calendar.example.test/private/secret/basic.ics",
      "trust": "invite_filtered",
      "description": "Primary personal calendar: appointments, reminders, and external invites."
    },
    {
      "id": "household-cal",
      "kind": "ics",
      "label": "Household",
      "url": "https://calendar.example.test/private/household/basic.ics",
      "trust": "trusted",
      "description": "Shared family and school calendar; multi-day entries often mark travel or holidays."
    },
    {
      "id": "tripit",
      "kind": "tripit_ics",
      "label": "TripIt",
      "url": "https://travel.example.test/feed/private/secret/tripit.ics",
      "description": "Confirmed flight, train, and accommodation bookings (booking codes scrubbed)."
    },
    {
      "id": "mail",
      "kind": "mail",
      "label": "Mail",
      "url": "http://127.0.0.1:8794/mcp",
      "headers": { "Host": "mail.example.com" },
      "token_env": "MAIL_BEARER_TOKEN",
      "tags": ["child", "home"],
      "lookback_days": 7,
      "description": "Prepared Mail Gateway: deliveries, invoices, travel changes, and school or home updates."
    },
    {
      "id": "taskgo",
      "kind": "taskgo",
      "path": "~/.projects",
      "description": "Active projects and tasks; look for timely intersections without nagging."
    },
    {
      "id": "private-skills",
      "kind": "skills",
      "path": "~/.private/skills",
      "description": "Trusted personal profile, clothing sizes and brand affinities, and home manuals."
    },
    {
      "id": "pinboard",
      "kind": "pinboard",
      "path": "~/.pinboard",
      "description": "Saved bookmarks and reading notes."
    },
    {
      "id": "chalk",
      "kind": "chalk",
      "url": "http://127.0.0.1:3000",
      "headers": { "Host": "chalk.example.test" },
      "description": "Tracked retail markdowns; surface only standout drops in preferred brands and fitting sizes."
    },
    {
      "id": "home-weather",
      "kind": "weather",
      "label": "Local",
      "latitude": 51.5,
      "longitude": -0.12,
      "description": "7-day local home weather forecast."
    }
  ]
}
```

## Collecting Context and Generating a Briefing

`daybrief collect` builds a sanitized, read-only Stage 1 snapshot across
configured `inputs[]` in `config.json` without calling a model:

- **`taskgo`:** active, ready, blocked, due-soon, and dormant projects/tasks
  (preserving `https://` links from `STATUS.md` and open tasks) plus recent
  commit activity (browsable by Stage 2 under its `id`).
- **`ics`:** local `.ics` files, public holiday/clock-change feeds, or private
  Secret `.ics` URLs (`0600` in `config.json`—never logged or included in
  snapshots). Supports `label` (with automatic `X-WR-CALNAME` fallback) and
  `trust`: `"invite_filtered"` (default: enforces `owner_emails`, drops
  unaccepted `PARTSTAT=NEEDS-ACTION` external invites, and strips
  `DESCRIPTION`/URLs on external organizers) or `"trusted"` (preserves
  descriptions on shared household/child calendars and curated holiday feeds
  while dropping cancelled or declined events).
- **`tripit_ics`:** private TripIt `.ics` travel feeds spanning upcoming trips
  (`+365d`) and compact past trips (`-18m`), stripping PNRs/confirmation codes,
  13-digit e-ticket numbers, loyalty/KTN numbers, PINs, and URLs while
  preserving carriers, routes, terminals, times, and hotels.
- **`mail`:** stateless Streamable HTTP client to Prepared Mail Gateway
  (`POST /mcp`, authenticating via `headers` or `Authorization: Bearer` from
  `token_env`, default `MAIL_BEARER_TOKEN`, over `lookback_days`, default `7`,
  clamped `1..30`; skips non-loopback gateways when `AGENT_OFFLINE=1`). Stage 1
  pulls `mail_status`, structured summaries (`orders`, `invoices`, `shipping`,
  `travel`, `threads`), non-bulk `action_needed` and configured `tags` metadata,
  and withheld `<30m` or `auth_or_secret` stubs (`message_id`, `gmail_url`,
  `rfc822_message_id`) while consuming `0` message-read budget and tracking
  `mail:<message_id>` deltas and cooldowns. Email is strictly an intersection
  and timely-logistics source—never an unread count, unanswered-email queue, or
  inbox-triage reminder. Third-party email facts are paraphrased (never quoted
  verbatim), and withheld items note the gateway boundary with backstage deep
  links (`gmail_url`, `rfc822_message_id`).
- **`skills` & `files`:** read-only excerpts, sizing, and brand affinities from
  `personal-profile` and `home-manual`, plus any extra read-only Markdown/text
  reference directories (`kind: "files"`) browsable by Stage 2 under their `id`.
- **`pinboard`:** reads `bookmarks/YYYY.jsonl` from the Pinboard Git mirror
  without `PINBOARD_API_TOKEN`.
- **`chalk`:** queries Chalk's read-only `GET /api/products` HTTP API (`url` +
  optional `headers`, passing `my_brand` from `personal-profile` or `q` from
  Stage 2 with tile/size aggregation and write-through caching), or falls back
  to `products.db` (`path`) via SQLite `?mode=ro&immutable=1`.
- **`weather`:** 7-day Open-Meteo forecast(s) cached under
  `$XDG_CACHE_HOME/daybrief` (honouring `AGENT_OFFLINE=1`).
- **Input descriptions & snapshot diffs:** passes each input's sanitized
  `{id, kind, label, description, browsable_files}` entry to Stage 2 alongside
  deterministic `delta_since_last_brief` + `recent_activity_7d` diffs
  (supporting morning, twice-daily, and ad-hoc runs while `--dry-run` leaves
  baselines untouched).

`daybrief generate` runs Stage 1 collection followed by the multi-turn read-only
Stage 2 Morning Editor (`list_source_files`, `search_source_text`,
`read_source_file`, `search_bookmarks`, `query_price_drops`, optional
`search_mail` / `query_mail_structured` / `read_mail_message` (`≤ 5` reads/run)
/ `extract_from_mail` (`≤ 2` calls/run) when `mail` is active, and single-wave
`≤ 120`-character scrubbed `web_scout`—zero shell or write tools), verifies
emitted inline Markdown links against URLs observed in the snapshot or tool
responses (stripping Markdown image embeds, `file://` paths, and unverified
URLs), validates constitutional integrity, and records the briefing, snapshot
hashes, and cooldowns:

```bash
daybrief collect --json
daybrief generate
daybrief generate --dry-run --json
daybrief show
daybrief show --backstage
```

## Feedback and Weekly Retrospectives

Record explicit user notes, question answers, outcomes, or item snoozes in
operational memory:

```bash
daybrief feedback "Prefer Heathrow over Gatwick for early flights" --kind preference
daybrief feedback "Snooze exterior paint until dry forecast" --item DB-20261128-2 --kind snooze
```

Run the separate retrospective over a bounded window (default 7 days) to propose
or apply an evidence-linked, ≤ 2,000-character revision to
`editorial-guidance.md`, or roll back the latest change:

```bash
daybrief retro --dry-run
daybrief retro
daybrief retro --rollback
```

## MCP Server

`daybrief mcp` serves the operational store over stdio, or with `--http` over
Streamable HTTP at `/mcp` (port `8795` by default):

```bash
claude mcp add daybrief -- daybrief mcp
daybrief mcp --http
```

- **Tools:** `get_today_brief` (`readOnlyHint: true`, returns both
  `deliver_verbatim_to_user` and `backstage_context_for_followups_only`),
  `get_brief` (`readOnlyHint: true`), `list_briefs` (`readOnlyHint: true`), and
  `record_feedback` (`readOnlyHint: false`, writes only to Daybrief's feedback
  and snooze tables).
- **Prompts & instructions:** Exposes the `morning-brief` MCP prompt and server
  `instructions` so scheduled cloud tasks (Gemini Scheduled Actions, ChatGPT
  Scheduled Tasks, Claude Routines) follow the presenter rules even without a
  local `SKILL.md` file.
- **Access, Bearer auth & logging:** `--bearer-token`
  (`DAYBRIEF_MCP_BEARER_TOKEN` / `MCP_BEARER_TOKEN`, supporting comma-separated
  `label:token` pairs) and/or `--access-team` + `--access-aud` require either a
  valid `Authorization: Bearer` token or `Cf-Access-Jwt-Assertion` JWT on every
  HTTP path except unauthenticated `GET /up`. Without either configured,
  `--http` binds loopback only. Request records (never briefing or feedback
  prose) are written to `$XDG_STATE_HOME/daybrief/mcp.jsonl` and read by
  `mcp logs`.

## Reference

- [Command Index](references/command-index.md): every command's `--help`.
