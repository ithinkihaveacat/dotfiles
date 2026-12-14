---
name: learn-about
description: >-
  Explicit-invocation only: fetches a curated documentation bundle, GitHub
  repository, or local directory via the bundled `context` CLI and loads it
  into the current conversation (directly when small, or via single-shot
  distillation when large). Invoke only when explicitly requested by the user
  (`/learn-about`, `$learn-about`, or `@learn-about`); never activate
  automatically.
disable-model-invocation: true
compatibility: >-
  Requires Python 3.11+ (via uv). Network access is needed for uncached remote
  targets, and `GEMINI_API_KEY` is needed when distilling bundles larger than
  ~120 KB or routing indirect natural-language topics. Honors `AGENT_OFFLINE=1`
  to serve cached direct-sized bundles without network.
---

# Learn About (`learn-about`)

The user is proactively priming this conversation for upcoming work using the
bundled `context` CLI (`context` on `$PATH` or `<skill-dir>/scripts/context`).
Treat loaded material as high-authority and more current than pretraining (while
still noting internal contradictions), and weight the user's explicit focus over
earlier conversation turns.

## 1. Run `context brief`

Pass the user's prompt (or appended `ARGUMENTS:`) following the skill invocation
directly to `context brief --request`. Redirect `stdout` to a temporary file so
tool output limits never silently truncate a full bundle or large briefing,
while capturing the status line printed to `stderr`:

```bash
tmp=$(mktemp "${TMPDIR:-/tmp}/brief-XXXXXX.md")
context brief --request "<user prompt after /learn-about>" > "$tmp"
```

- **Empty prompt, `catalog`, or `list`:** `context brief --request ""` prints
  the catalog table directly; display it to the user and ask which topic to
  load.
- **Explicit CLI options:** Run `context brief --help` when overriding the model
  (`--model`), thinking level (`--thinking`), direct-load threshold
  (`--max-raw-bytes`), or cache (`--force`).
- **Errors:** If `context brief` exits non-zero (unknown topic, offline cold
  cache, or network failure), delete the empty `"$tmp"`, report the exact error
  (and any suggested catalog entries) from `stderr`, and **stop**—never answer
  from pretraining memory as though the bundle had loaded.
  - *No `GEMINI_API_KEY` fallback:* When a large bundle (> ~120 KB) fails only
    because `GEMINI_API_KEY` is unset, `stderr` prints the saved raw bundle
    path; delegate that file to a read-only subagent focused on the user's
    prompt instead of reading the raw file directly into this conversation.

## 2. Read into Context and Print a Brief Receipt

Read `"$tmp"` completely into context, paginating past per-read line/byte caps
until EOF—do not rewrite or summarize what you just read, because it is already
in context. Leave the underlying source bundle path reported on `stderr` on disk
for follow-up drill-downs or post-compaction recovery.

Close with a **short** receipt stating:

- **Context added:** direct vs. distilled, raw size vs. size added (from
  `stderr`), and the saved source bundle path.
- **Key deltas learned:** 2–4 terse bullets highlighting non-obvious facts now
  grounded in context (new defaults, breaking changes, gotchas, or doc
  discrepancies).
