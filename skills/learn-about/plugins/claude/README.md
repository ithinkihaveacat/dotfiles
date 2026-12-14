# Learn About for Claude Code

A Claude Code function-hooks plugin that intercepts `/learn-about` locally with
zero main-model turns, runs the shared `context brief --request ... --json` CLI,
displays the Load Receipt directly, and injects loaded briefings into the
session system prompt via `prompt.compose` (surviving compaction and avoiding
`UserPromptSubmit`'s character truncation limits).

## Install

In this dotfiles checkout, `install.sh --only agents` installs and enables this
plugin at user scope from the local marketplace at `skills/learn-about/plugins`.

Manual equivalent from the repository root:

```bash
claude plugin install learn-about --scope user \
  --marketplace "$PWD/skills/learn-about/plugins"
```

For single-session development:

```bash
claude --plugin-dir skills/learn-about/plugins/claude
```

## Verify

```bash
claude plugin validate skills/learn-about/plugins/claude
prove skills/learn-about/tests/test-learn-about-claude
```

In a live session (with `--plugin-dir` or installed at user scope):

1. Run `/learn-about` — prints the catalog table immediately with zero model
   turns.
1. Run `/learn-about ./skills/learn-about` — prints the Load Receipt and injects
   the bundle into session context.
1. Ask a follow-up question about a specific detail in the loaded bundle to
   confirm `prompt.compose` injected it into the model's context.

## Limits

- **Organization-managed installs:** `prompt.compose` does not run for
  user-installed plugins where an organization manages Claude Code; use the
  regular `learn-about` skill workflow there.
- **Plugin API version:** Uses the function-hooks API (Claude Code 2.1.299+,
  same as `skills/agent-config/plugins/andon/claude`).
