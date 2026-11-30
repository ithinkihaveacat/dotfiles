---
name: mail-gateway
description: >-
  Category 5 Prepared Mail Gateway CLI and MCP server. Syncs bounded Gmail
  read-only history into a prepared SQLite store with a >=30-minute internalDate
  age floor, hidden HTML/CSS/Unicode and magic-login URL stripping, isolated
  zero-tool Gemini classification (orders, invoices, shipping, travel, threads,
  auth_or_secret) stored in messages.structured_json, Gmail deep links
  (gmail_url) and rfc822_message_id references, and rate-limited Read Level 3
  Streamable HTTP and stdio MCP tools.
compatibility: Requires Python 3.11+ (via uv) and online access (GEMINI_API_KEY).
---

# Prepared Mail Gateway

`mail-gateway` implements a read-only Category 5 Vaulted Gateway for Gmail. It
holds `gmail.readonly` only on the trusted host and exposes a rate-limited,
age-gated, sanitised Read Level 3 Streamable HTTP (`/mcp`) and stdio MCP
interface (`mail-gateway-mcp`).

## Key Boundaries

- **Read-only:** Never requests or implements send, compose, modify, or delete.
- **Online-only:** Fails fast when `AGENT_OFFLINE=1` is set; Phase 2
  categorisation and auth gating always use the Gemini Decisions API
  (`gemini-decision-1`, zero generated output tokens), followed by isolated
  zero-tool structured extraction (`gemini-flash-lite-latest`) only for non-auth
  structured categories (no heuristic fallback).
- **Age floor (`>=30m`):** Enforced on provider `internalDate` (never the
  spoofable `Date:` header) across all CLI and MCP queries.
- **Sanitisation:** Decodes RFC 2047 headers and strips scripts, styles,
  comments, CSS-hidden elements, invisible Unicode (including Tag block
  `U+E0000–U+E007F` and variation selectors), and magic-login, password-reset,
  redirect-wrapped, or token-bearing URLs across both subjects and bodies.
- **Withholding & deep links:** `auth_or_secret` messages (detected
  deterministically and by the isolated zero-tool classifier) have their body
  and subject withheld and are never stored raw in SQLite; only `message_id`,
  sender metadata, a closed `secret_kind` label, `gmail_url` (respecting
  optional `account_email` in `config.toml`), and `rfc822_message_id` (when
  present) are exposed so the owner can open them directly in their mail client.
- **JSON category metadata & optional tags:** Per-category structured fields
  (`orders`, `invoices`, `shipping`, `travel`, `threads`, `auth_or_secret`) live
  in `messages.structured_json` and are queried via SQLite JSON operators.
  `action_needed` is persisted on all non-auth messages. Existing Gmail labels
  are passed as an optional hint (maintaining Gmail filters is not required). An
  optional host-local TOML config (`MAIL_GATEWAY_CONFIG` or
  `<data_dir>/config.toml`) can declare `account_email`, `gmail_query`, extra
  `bulk_labels`, and custom `[tags]` (`tag = "description"`), which are
  evaluated as additional `noul` questions in the same Decisions API forward
  pass and filterable via `list --tag`.
- **Incremental sync & token telemetry:** `mail-gateway sync` skips messages
  already stored in SQLite by default (pass `--reclassify` to re-run
  classification after changing `[tags]` or `bulk_labels`), excludes sent,
  drafts, spam, and trash, reports Gemini call/token usage in `sync` output and
  cumulative `status.usage`, and writes `$AGENT_TELEMETRY_JSON` when set.
- **Structured attachments:** Attachment metadata (`filename`, `mime_type`,
  `size_bytes`, `extracted`) is stored separately from `normalized_text` in
  `messages.attachments_json` (`[]` for withheld messages). For non-bulk,
  tagged, or structured-category messages, small PDF/`.ics`/text/CSV attachments
  (`<=2 MB`, up to 3/message) have their text extracted, Phase 1 sanitised
  (failing closed on secrets), and stored in `attachments_json`. `list`/`query`
  expose metadata only; `read` returns full structured records; Stage 2b
  extraction and `map` render body and extracted attachments together for LLM
  prompts.
- **Diagnostics & decision scores:** Stage 2a numeric probabilities
  (`decision_scores`, zero email content/secrets) are persisted in
  `messages.decision_scores_json` and returned on `read` and
  `query auth_or_secret` (never on `<30m` stubs). Run
  `mail-gateway trace <file.eml> [--dir DIR]` to replay a downloaded `.eml`
  through Phase 1, Stage 2a scores, attachment extraction, and Stage 2b without
  modifying SQLite.
- **Hard budgets:** Hourly and daily message-read caps and lookback caps are
  persisted in SQLite per caller.
