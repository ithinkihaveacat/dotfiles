---
name: learn-about
description: >-
  Explicit-invocation only: fetches a curated documentation bundle, GitHub
  repository, or local directory via the bundled `context` CLI and loads it
  into the current conversation (directly when it fits, or via a thorough
  subagent briefing when large). Invoke only when explicitly requested by the
  user (`/learn-about`, `$learn-about`, or `@learn-about`); never activate
  automatically.
disable-model-invocation: true
compatibility: >-
  Requires Python 3.11+ (via uv) and network access for uncached remote
  targets. Honors `AGENT_OFFLINE=1` to serve cached bundles without network.
---

# Learn About (`learn-about`)

The user is proactively priming this conversation for upcoming work using the
bundled `context` CLI (`context` on `$PATH` or `<skill-dir>/scripts/context`).
`context show` returns a structured Markdown bundle of curated, up-to-date
primary sources (selected official docs, specs, and repositories)—treat it as
high-authority and more current than pretraining (though not infallible, so
still note internal contradictions). Because the user explicitly asked for this
context, **do not be timid about consuming context budget**—the goal is to
genuinely load the material so later turns have accurate, detailed knowledge.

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
     be passed directly to `context show`). If no catalog entry matches and the
     user did not supply a GitHub URL or local directory, report that no match
     was found, list the closest catalog entries (or ask for a URL/path), and
     **stop**—do not silently fall back to web search or pretraining memory.
  1. Pass `--force` to `context show` only if the user asks for a fresh fetch.
  1. Preserve any narrowing clause (such as `"especially the system prompt"`) as
     the primary focus. **Trust the user's prompt over prior conversation:**
     assume the user knows what is coming next, and weight what you load heavily
     toward what they explicitly asked for—even if it looks like a digression
     from earlier turns.

## 2. Fetch to a Temporary File

Redirect `context show` to a temporary file first and check its size:

```bash
tmp=$(mktemp "${TMPDIR:-/tmp}/context-XXXXXX.md")
context show <target> > "$tmp"
wc -lc "$tmp"
```

If `context show` exits non-zero (for example, an offline cold cache under
`AGENT_OFFLINE=1`, a network failure, or an invalid target), remove the empty
temp file, report the exact error to the user, and **stop**—never answer from
pretraining memory as though the bundle had loaded.

## 3. Load into Active Context

Choose how to bring `"$tmp"` into this conversation based on its size (1 token ≈
4 bytes of Markdown):

- **Fits comfortably in context (≤ ~120 KB / ~30k tokens):** **Read the entire
  file directly into context—do not rewrite it as a summary**, because the full
  text is already in your context once read. Many file-reading tools truncate
  each call (for example at ~800 lines or 45 KB); **paginate until EOF** so no
  part of the bundle is silently skipped. Then go straight to Step 4.
- **Too large to load raw (> ~120 KB / ~30k tokens):** Do **not** dump the raw
  file into this conversation—distill it first to avoid context bloat. Prefer
  delegating `"$tmp"` to a **read-only subagent** with the user's prompt and the
  **Briefing Rubric** below: tell it to read the Table of Contents at the top of
  `"$tmp"` (which lists exact line ranges per entry), read all relevant entries
  completely (paginating past per-read ceilings), and return only the finished
  briefing. If a subagent is unavailable or fails, distill `"$tmp"` using the
  best mechanism available in your environment.

## Briefing Rubric (for Large Bundles)

Pass these rules verbatim when delegating to a subagent so the injected briefing
is rich enough to act on in later turns:

1. **Stay strictly grounded:** Treat `"$tmp"` as the sole source of truth. Do
   not rely on stale pretraining memory for versions, flags, or deprecations;
   state explicitly when something is not covered in the bundle.
1. **Center the user's prompt:** Take surrounding conversation context into
   account only lightly. Start with a concise high-level overview (current
   API/CLI surface, recommended defaults, deprecations), then go deep on the
   user's stated focus (exact syntax, parameters, config keys, file paths, and
   minimal working examples).
1. **Do not over-compress:** Size the briefing to the topic and focus—expect to
   use a substantial budget (up to ~15k–30k tokens when the topic is broad or
   complex, shorter if the focus is narrow). Preserve exact schemas, flags,
   tables, and code snippets rather than paraphrasing them away.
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

Keep `"$tmp"` on disk (do not delete it) so follow-up drill-downs or
post-compaction recovery can re-read exact sections verbatim without
re-fetching. End with a **short** receipt (keep it tight to minimize extra token
overhead) stating:

- **Context added:** whether the full bundle was loaded directly or distilled,
  plus raw size vs. size added to context (bytes or estimated tokens, e.g.
  `~85 KB / ~21k tokens loaded directly` or
  `~1.7 MB raw → ~12 KB / ~3k tokens added`) and the saved `"$tmp"` path.
- **Key deltas learned:** 2–4 terse bullets highlighting what is now grounded in
  context that would not otherwise be obvious (such as new defaults, breaking
  changes, or doc discrepancies).
