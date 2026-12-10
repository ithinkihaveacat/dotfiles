---
name: ctx
description: >-
  Fetches curated documentation bundles, GitHub repositories, or local
  directories into the conversation using the `ctx` CLI (for example `skills`,
  `mcp`, `gemini-api`, `kamal`, or a GitHub URL). Use when invoked directly
  (`/ctx`, `$ctx`, `@ctx`) or when the user asks to load a `ctx` catalog bundle.
compatibility: >-
  Requires Python 3.11+ (via uv) and network access to fetch uncached remote
  targets. Honors `AGENT_OFFLINE=1` to serve cached bundles without network.
  Optional: `pascal` or `emerson` on `$PATH` for single-pass synthesis of large
  bundles.
---

# Context Bundles (`ctx`)

Load structured Markdown documentation bundles into this conversation using
`ctx` (on `$PATH` or `<skill-dir>/scripts/ctx`).

## Parsing the Request

Inspect the user's message (or appended `ARGUMENTS:`) following the skill
invocation:

- **No target given** (or `catalog` / `list`): run `ctx catalog` and display the
  available catalog entries.
- **Target given**: the first non-flag token is the target—a catalog entry name
  (such as `skills` or `mcp`), a GitHub URL, or a local directory path. Pass
  `--force` to `ctx show` if the user asks to refresh or bypass the cache. Treat
  any remaining text as the user's question or task to answer from the bundle.

## Loading Strategy

Always capture `ctx show` output to a temporary file first so bulky bundles
never truncate or flood the conversation:

```bash
tmp=$(mktemp "${TMPDIR:-/tmp}/ctx-XXXXXX.md")
ctx show <target> > "$tmp"
wc -lc "$tmp"
```

Choose how to consume `"$tmp"` based on its size and the user's request:

| Case                                               | Strategy                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| :------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Small bundle** (≤ 500 lines and ≤ 30 KB)         | Read `"$tmp"` directly into context.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| **Large bundle + broad or cross-cutting question** | 1. If `pascal` (concise Q&A) or `emerson` (deep synthesis) is on `$PATH` and succeeds (skip when `AGENT_OFFLINE=1`, and fall through immediately on API/quota errors), pipe `"$tmp"` into it (`pascal - "QUESTION" < "$tmp"` or `emerson "PROMPT" < "$tmp"`) so the full bundle is read in one pass without bloating this conversation.<br>2. Otherwise, if read-only subagents are available, delegate reading and summarizing `"$tmp"` to a subagent.<br>3. Otherwise, read the Table of Contents (first ~60 lines) and load the relevant entry line ranges. |
| **Large bundle + pinpoint lookup or exact syntax** | Read the Table of Contents at the top of `"$tmp"` (which lists exact line ranges for every entry) and read only the matching entry ranges verbatim so flags, schemas, and examples are not paraphrased.                                                                                                                                                                                                                                                                                                                                                        |
| **Large bundle + no question given**               | Read and show the Table of Contents along with `"$tmp"`, then ask which entries to load or summarize (unless the user asked for an overview/summary, in which case use the broad-question strategy above).                                                                                                                                                                                                                                                                                                                                                     |

## Output Rules

- **Cite canonical URLs:** Each entry header lists a `Published URL`. Prefer
  that canonical URL when citing documentation to the user.
- **Offline mode:** When `AGENT_OFFLINE=1` is set, `ctx show` serves any cached
  copy regardless of age and exits non-zero on a cold cache instead of reaching
  the network.
- **Cache refresh:** Catalog and URL targets are cached for 24 hours; pass
  `--force` only when the user asks for a fresh fetch.
