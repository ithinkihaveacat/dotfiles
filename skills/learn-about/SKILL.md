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

The user is proactively priming this conversation with up-to-date reference
material they expect to need for upcoming work. Use the bundled `context` CLI
(`context` on `$PATH` or `<skill-dir>/scripts/context`) to fetch the source
material and distill a focused briefing into active context.

## 1. Parse the Request

Read the user's prompt (or appended `ARGUMENTS:`) following the skill
invocation—for example,
`/learn-about the gemini-api, especially the system prompt`:

- **No topic given** (or `catalog` / `list`): run `context catalog --json`,
  display the available entries with their descriptions, and ask which topic to
  load.
- **Topic + optional focus:**
  1. Run `context catalog --json` to match the user's topic phrase against
     catalog names and descriptions (GitHub URLs and local directory paths can
     be passed directly to `context show`).
  1. Pass `--force` to `context show` only if the user asks for a fresh fetch.
  1. Preserve any narrowing clause (such as `"especially the system prompt"`) as
     the primary focus. **Trust the user's prompt over prior conversation:**
     assume the user knows what is coming next, and weight the briefing heavily
     toward what they explicitly asked for—even if it looks like a digression
     from earlier turns.

## 2. Fetch to a Temporary File

Redirect `context show` to a temporary file first so large bundles (hundreds of
KB to several MB) never truncate or flood this conversation:

```bash
tmp=$(mktemp "${TMPDIR:-/tmp}/context-XXXXXX.md")
context show <target> > "$tmp"
wc -lc "$tmp"
```

## 3. Summarize into Active Context

- **Small bundle** (≤ 500 lines and ≤ 30 KB): read `"$tmp"` directly and write
  the briefing yourself.
- **Large bundle** (> 500 lines or > 30 KB): do **not** dump the raw file into
  this conversation—it must be summarized first. Prefer delegating `"$tmp"` to a
  **read-only subagent** with the user's prompt and the **Briefing Rubric**
  below: tell it to read the Table of Contents at the top of `"$tmp"` (which
  lists exact line ranges per entry), inspect the relevant entries, and return
  only the finished briefing. If a subagent is unavailable or fails, summarize
  `"$tmp"` using the best mechanism available in your environment.

## Briefing Rubric

Follow these rules (and pass them verbatim when delegating to a subagent) so the
injected briefing is immediately usable in later turns:

1. **Stay strictly grounded:** Treat `"$tmp"` as the sole source of truth. Do
   not rely on stale pretraining memory for versions, flags, or deprecations;
   state explicitly when something is not covered in the bundle.
1. **Center the user's prompt:** Take surrounding conversation context into
   account only lightly. Start with a concise high-level overview (current
   API/CLI surface, recommended defaults, deprecations), then go deep on the
   user's stated focus (exact syntax, parameters, config keys, file paths, and
   minimal working examples).
1. **Highlight the novel, fragile, and contradictory:** Call out non-obvious
   gotchas, silent failure modes, default behaviors, and any discrepancies
   between entries in the bundle.
1. **Keep it dense and structured:** Use headings, tables, and exact code
   snippets rather than filler prose. Avoid meta-commentary ("the documentation
   says...").
1. **Cite canonical Published URLs:** Each entry header lists a `Published URL`
   (or source URL). End the briefing with a compact **References** list using
   those canonical URLs.

## 4. Close with a Brief Load Receipt

Clean up `"$tmp"` (unless the user asked to keep it), then append a **short**
closing receipt (keep it tight to minimize token overhead) stating:

- **Context added:** raw bundle size vs. briefing size (bytes or estimated
  tokens, e.g. `~1.7 MB raw → ~9 KB / ~2.3k tokens added`).
- **Key deltas learned:** 2–4 terse bullets highlighting what is now grounded in
  context that would not otherwise be obvious (such as new defaults, breaking
  changes, or doc discrepancies).
