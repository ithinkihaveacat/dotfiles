---
name: mail-gateway
description: >-
  Category 5 Prepared Mail Gateway CLI and MCP server. Syncs bounded Gmail
  read-only history into a prepared SQLite store with a >=30-minute internalDate
  age floor, hidden HTML/CSS/Unicode and magic-login URL stripping, isolated
  zero-tool Gemini classification (orders, invoices, shipping, travel, threads,
  auth_or_secret) stored in messages.structured_json, rate-limited Read Level 3
  Streamable HTTP and stdio MCP tools, and an owner-only step-up CLI verb.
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
- **Withholding:** `auth_or_secret` messages (detected deterministically and by
  the isolated zero-tool classifier) have their body and subject withheld; only
  `message_id`, sender metadata, a closed `secret_kind` label, and an owner
  step-up command are exposed.
- **JSON category metadata & optional tags:** Per-category structured fields
  (`orders`, `invoices`, `shipping`, `travel`, `threads`, `auth_or_secret`) live
  in `messages.structured_json` and are queried via SQLite JSON operators.
  `action_needed` is persisted on all non-auth messages. Existing Gmail labels
  are passed as an optional hint (maintaining Gmail filters is not required). An
  optional host-local TOML config (`MAIL_GATEWAY_CONFIG` or
  `<data_dir>/config.toml`) can declare extra `bulk_labels` and custom `[tags]`
  (`tag = "description"`), which are evaluated as additional `noul` questions in
  the same Decisions API forward pass and filterable via `list --tag`.
- **Incremental sync & token telemetry:** `mail-gateway sync` skips messages
  already stored in SQLite by default (pass `--reclassify` to re-run
  classification after changing `[tags]` or `bulk_labels`) and reports Gemini
  call/token usage in both `sync` output and cumulative `status.usage`.
- **Hard budgets:** Hourly and daily message-read caps and lookback caps are
  persisted in SQLite per caller.
- **Owner step-up:** `mail-gateway step-up [--list | <message_id>]` reads the
  owner-only `vault_messages` table directly on the host (retained up to 7 days
  and never exposed over HTTP or MCP).
