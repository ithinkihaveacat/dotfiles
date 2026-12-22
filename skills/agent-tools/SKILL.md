---
name: agent-tools
description: >-
  CLI AI tools for Gemini-backed research (oracle, scout, emerson), multi-file
  repo editing (caxton), image and screenshot analysis, smart cropping, receipt
  extraction (pacioli), boolean text checks (satisfies), cold-review working-tree
  attestation (attest), GitHub and doc context fetchers, Android UI automation
  (popper), and Markdown cleanup. Use when running these tools or choosing
  between them.
compatibility: >-
  Requires curl, jq, and uv. Image tools also need base64 and magick
  (ImageMagick). Gemini tools need GEMINI_API_KEY and network access to
  generativelanguage.googleapis.com.
---

# Agent Tools

This skill bundles CLI tools for AI-backed research, multi-file editing, image
analysis, and context gathering. Run each tool directly from `$PATH` or via
`<skill-dir>/scripts/<tool>`.

Run `<tool> --help` for full flags, defaults, and exit codes. If your
environment blocks running `--help`, search
[Command Index](references/command-index.md) with `grep` instead of loading the
whole file.

## Shared Rules

- **API keys:** Gemini tools read `GEMINI_API_KEY`. `gh-markdown` reads
  `GITHUB_TOKEN`.
- **Model override:** Every Gemini tool accepts `--model MODEL` and reads
  `GEMINI_MODEL` (`--model` wins). Built-in defaults fit each task; override
  only when you have a reason.
- **Script source:** If a tool lacks a flag or hits a local dependency problem,
  read its source in `scripts/`.

## Choosing a Reasoning or Editing Tool

| Tool          | Search & grounding             | Execution                         | Edits disk?    | Best for                                                                               |
| :------------ | :----------------------------- | :-------------------------------- | :------------- | :------------------------------------------------------------------------------------- |
| **`emerson`** | None (`stdin` only)            | Single-turn Unix filter           | No             | Distilling text you already gathered into a grounded ~3,000-word essay                 |
| **`scout`**   | Google Search + unwrapped URLs | Fast lookup (~3–5 s)              | No             | Quick web checks and finding canonical URLs before scraping or browsing                |
| **`oracle`**  | Google Search/Maps + Python    | Single-turn consultation (\<1 MB) | No             | Deep architectural research, trade-offs, and multimodal synthesis                      |
| **`caxton`**  | Search/Code + repo file tools  | Multi-turn agent loop             | Yes (`--edit`) | Multi-file refactoring, doc-code sync, and whole-tree audits (>1 MB via `--no-inline`) |

## Tool Index

### Research, Editing, and Context

- **`oracle`** — Deep one-shot consultation over files, directories, and search.
  `oracle "PROMPT" [FILE_OR_DIR ...]`
- **`scout`** — Fast Google-grounded web check with unwrapped canonical URLs.
  `scout "QUESTION"`
- **`caxton`** — Autonomous multi-turn repo reader and editor.
  `caxton "PROMPT" --edit docs/ --read docs/README.md`
- **`emerson`** — Closed-world essay analysis from `stdin`.
  `emerson "PROMPT" < input.md`
- **`gh-markdown`** — Fetches a GitHub PR, issue, or workflow run as Markdown.
  `gh-markdown https://github.com/owner/repo/pull/123`
- **`pascal`** — Lightweight single-turn text Q&A and summarization filter.
  `pascal "PROMPT" < file.txt`

### Checks, Extraction, and Benchmarks

- **`attest`** — Binds cold-review attestation receipts to exact, read-only
  workspace digests (`subject`, `challenge`, `fetch`, `record`, `status`,
  `require`) without mutating `.git/index` or `.git/objects`, with pluggable
  workspace backends from sibling `plugins/*.py` and
  `~/.config/attest/plugins/*.py` (`--plugin-template`).
  `attest challenge --predicate NAME --rubric FILE --target DIR` (`--repo`
  alias)
- **`satisfies`** — Boolean check on `stdin`; exit code is the answer (`0` true,
  `1` false). `satisfies "CONDITION" < file.txt`
- **`pacioli`** — Extracts a structured purchase record from a receipt email.
  `pacioli < order.eml`
- **`token-count`** — Counts Gemini tokens for `stdin` or files.
  `token-count < doc.md`
- **`socrates`** — Evaluates answers against a question set. `socrates --help`
- **`benchmarker`** — Runs parallel benchmarks across AI CLIs.
  `benchmarker --help`

### Images, Android, and Markdown Cleanup

- **`screenshot-describe`** — Writes alt-text for a screenshot.
  `screenshot-describe screenshot.png`
- **`screenshot-compare`** — Lists visual differences between two images.
  `screenshot-compare before.png after.png`
- **`photo-smart-crop`** — Crops an image around its main subject.
  `photo-smart-crop input.jpg output.jpg`
- **`photo-query`** — Queries images with `@people` (single-file exit code `0`
  true, `1` false) or a JSON schema and filter.
  `photo-query "QUERY" --recursive --schema "field bool" --filter field ./photos`
- **`popper`** — Drives an Android UI over ADB using AI. `popper "GOAL"`
- **`markdown-clean`** — Strips Base64 data URIs, citation tags, non-breaking
  spaces, and copy-paste clutter (`--check` exits `1` if dirty).
  `markdown-clean [--check] file.md`
- **`markdown-embed-images`** — Embeds local images in Markdown within a byte
  budget. `markdown-embed-images file.md`
- **`gemini-api-doctor`** / **`opencode-api-doctor`** — Checks API keys, model
  access, and quotas. `gemini-api-doctor`

## Non-Obvious Gotchas

- **`oracle` is stateless:** Each call starts fresh and remembers nothing from
  earlier calls. For a follow-up, pass the saved answer from
  `~/.local/state/oracle/answer_*.md` as a context file.
- **`oracle` rejects symlinks:** Any path containing a symlink exits `1`.
  Resolve paths with `realpath` first (for example, `$(realpath path)`). Use
  `--dry-run` to check payload size and resolved files before large or uncertain
  runs.
- **`caxton` argument order and safety:** Put `PROMPT` **before** path flags
  (`--edit`, `--read`). `--edit` needs a clean git worktree unless you pass
  `--force`. To edit a directory while keeping one file read-only, pass
  `--edit dir/ --read dir/keep.md` (the more specific `--read` wins). Preview
  non-trivial scopes with `--dry-run`.
- **`scout` query budget:** `scout` searches Google's web index and returns
  unwrapped canonical URLs, which can be broader than other built-in search
  tools. Each call bills multiple Google Search queries against a shared monthly
  allowance, so avoid parallel fan-out loops.
- **`popper` secrets:** Never put passwords or secrets in a `popper` goal
  string; `popper` sends the goal to Gemini.

## Reference Material

Load only when needed:

- [Command Index](references/command-index.md) — Auto-generated `--help` text
  for bundled tools (search with `grep` if `--help` is blocked).
- [Troubleshooting](references/troubleshooting.md) — API errors, rate limits,
  and ImageMagick or dependency fixes.
- [AFN](references/afn.md) — Agent-Friendly Notation for structured prompts.
- [Software Installation](references/software-installation.md) — Installing
  optional tools (`magick`, `uv`, and related packages).
