---
name: learn-about
description: >-
  Explicit-invocation only: fetches a curated documentation bundle, GitHub
  repository, or local directory via the bundled `context` CLI and injects a
  focused technical briefing into the current conversation. Invoke only when
  explicitly requested by the user (`/learn-about`, `$learn-about`, or
  `@learn-about`); never activate automatically.
disable-model-invocation: true
compatibility: >-
  Requires Python 3.11+ (via uv) and network access for uncached remote
  targets. Honors `AGENT_OFFLINE=1` to serve cached bundles without network.
---

# Learn About (`learn-about`)

Bootstrap this conversation with a grounded, focused technical briefing from a
curated documentation catalog, GitHub repository, or local directory using the
bundled `context` script (`context` on `$PATH` or
`<skill-dir>/scripts/context`).

## 1. Parse the Request

Read the user's natural-language request (or appended `ARGUMENTS:`) following
the skill invocation—for example,
`/learn-about the gemini-api, especially the system prompt`:

- **No topic given** (or `catalog` / `list`): run `context catalog`, display the
  available entries, and ask which topic to load.
- **Topic + optional focus:**
  1. Run `context catalog` if needed to match the user's topic phrase to a
     catalog entry (for example, `"the gemini-api"` → `gemini-api`). GitHub URLs
     and local directory paths can be passed directly to `context show`.
  1. Pass `--force` to `context show` only if the user asks for a fresh fetch.
  1. Capture any narrowing clause (such as `"especially the system prompt"`) as
     the briefing's primary focus.

## 2. Fetch to a Temporary File

Always redirect `context show` to a temporary file first so large bundles
(hundreds of KB to several MB) never truncate or flood the active conversation:

```bash
tmp=$(mktemp "${TMPDIR:-/tmp}/context-XXXXXX.md")
context show <target> > "$tmp"
wc -lc "$tmp"
```

## 3. Summarize into Active Context

Choose how to distill `"$tmp"` into this conversation based on its size:

- **Small bundle** (≤ 500 lines and ≤ 30 KB): read `"$tmp"` directly and present
  the briefing below.
- **Large bundle** (> 500 lines or > 30 KB):
  1. **Preferred (self-contained, zero external deps):** Delegate `"$tmp"` to a
     **read-only subagent** using the **Briefing Rubric** below. Instruct it to
     read the Table of Contents at the top of `"$tmp"` first (which lists exact
     line ranges for every entry), inspect only the entries relevant to the
     topic and focus, and return only the finished briefing—keeping raw bundle
     text out of this conversation.
  1. **If subagents are unavailable:** Read the first ~60 lines of `"$tmp"` to
     inspect the Table of Contents, then read only the matching entry line
     ranges yourself and write the briefing.
  1. **Optional single-pass exemplar:** If a standalone long-context text
     summarizer CLI (such as `pascal - "<prompt>" < "$tmp"` for concise Q&A, or
     `emerson` when the user explicitly wants an essay-length synthesis) is
     available on `$PATH` and `AGENT_OFFLINE` is not set, you may use it as an
     alternative—falling back immediately to step 1 or 2 on any API or quota
     error.

## Briefing Rubric

When writing or delegating the briefing, follow these rules so the result is
immediately actionable in subsequent turns:

1. **Stay strictly grounded:** Treat `"$tmp"` as the sole source of truth. Do
   not rely on stale pretraining memory for versions, flags, or deprecations;
   state explicitly when something is not covered in the bundle.
1. **Prioritize the user's focus:** Give a concise high-level overview first
   (current API/CLI surface, recommended defaults, deprecations), then go deep
   on whatever focus the user named (exact syntax, parameters, config keys, file
   paths, and minimal working examples).
1. **Highlight the novel, fragile, and contradictory:** Call out non-obvious
   gotchas, silent failure modes, default behaviors, and any discrepancies
   between entries in the bundle.
1. **Keep it dense and structured:** Use headings, tables, and exact code
   snippets rather than filler prose. Avoid meta-commentary ("the documentation
   says...").
1. **Cite canonical Published URLs:** Each entry header lists a `Published URL`
   (or source URL). Include a short **References** section with those canonical
   URLs at the end of the briefing.

Clean up `"$tmp"` after the briefing is complete, unless the user asks to keep
it for follow-up inspection.
