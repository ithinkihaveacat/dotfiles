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
  to serve cached bundles without network (directly when small, or via the
  subagent fallback when large).
---

# Learn About (`learn-about`)

`/learn-about` is a **standalone context-priming command**: use it on its own
turn to load reference material before asking for implementation work (hook-
accelerated harnesses such as Antigravity Web/IDE intercept leading
`/learn-about` turns and terminate after loading).

The user is proactively priming this conversation for upcoming work using the
bundled `context` CLI (`context` on `$PATH` or `<skill-dir>/scripts/context`).
Treat loaded material as high-authority and more current than pretraining (while
still noting internal contradictions), and weight the user's explicit focus over
earlier conversation turns.

In Codex, use `$learn-about`. If the hook has already supplied a receipt,
catalog, or error for this turn, follow its reply instructions and stop.
Otherwise continue below, including when the hook leaves distillation to the
skill.

## 1. Run `context brief`

Pass the user's prompt (or appended `ARGUMENTS:`) following the skill invocation
directly to `context brief --request`. Redirect `stdout` to a temporary file so
tool output limits never silently truncate a full bundle or large briefing,
while capturing the status line and key deltas printed to `stderr`:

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
  - *Subagent fallback (no `GEMINI_API_KEY` or offline cached large bundle):*
    When a large bundle (> ~120 KB) fails only because `GEMINI_API_KEY` is unset
    or `AGENT_OFFLINE=1` blocks Gemini distillation and `stderr` prints a saved
    raw bundle path, read [Briefing Rubric](references/briefing-rubric.md) and
    delegate that file to a read-only subagent with the user's prompt and that
    rubric instead of reading the raw file directly into this conversation.

## 2. Read into Context and Print a Brief Receipt

Read `"$tmp"` completely into context, paginating past per-read line/byte caps
until EOF—do not rewrite or summarize what you just read, because it is already
in context. Leave the underlying source bundle path reported on `stderr` on disk
for follow-up drill-downs or post-compaction recovery.

Close with a **short** receipt stating:

- **Context added:** direct vs. distilled, raw size vs. size added (from
  `stderr`), and the saved source bundle path.
- **Key deltas learned:** reuse the key deltas printed on `stderr` when
  distilled, or write 2–4 terse bullets highlighting non-obvious facts now
  grounded in context when loaded directly (new defaults, breaking changes,
  gotchas, or doc discrepancies).
