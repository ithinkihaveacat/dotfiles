---
name: mail-gateway
description: >-
  Category 5 Prepared Mail Gateway CLI and HTTP/MCP server. Syncs bounded Gmail
  read-only history into a prepared SQLite store with a >=30-minute internalDate
  age floor, hidden HTML/CSS/Unicode and magic-login URL stripping, isolated
  zero-tool structured classification (orders, invoices, shipping, travel,
  threads, auth_or_secret), rate-limited Read Level 3 HTTP/MCP queries, and an
  owner-only step-up CLI verb.
compatibility: Requires Python 3.11+ (via uv).
---

# Prepared Mail Gateway

`mail-gateway` implements a read-only Category 5 Vaulted Gateway for Gmail. It
holds `gmail.readonly` only on the trusted host and exposes a rate-limited,
age-gated, sanitised Read Level 3 HTTP and MCP interface (`mail-gateway-mcp`).

## Key Boundaries

- **Read-only:** Never requests or implements send, compose, modify, or delete.
- **Age floor (`>=30m`):** Enforced on provider `internalDate` (never the
  spoofable `Date:` header) across all API and MCP queries.
- **Sanitisation:** Strips scripts, styles, comments, CSS-hidden elements,
  invisible Unicode (including Tag block `U+E0000–U+E007F`), and
  magic-login/password-reset/token-bearing URLs.
- **Withholding:** `auth_or_secret` messages (detected deterministically and by
  the isolated zero-tool classifier) have their body and subject withheld; only
  `message_id`, sender metadata, and an owner step-up command are exposed.
- **Hard budgets:** Hourly and daily message-read caps and lookback caps are
  persisted in SQLite per caller.
- **Owner step-up:** `mail-gateway step-up [--list | <message_id>]` reads the
  owner-only `vault_messages` table directly on the host (never exposed over
  HTTP or MCP).
