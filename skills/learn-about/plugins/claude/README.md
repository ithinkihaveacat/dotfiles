# Learn About for Claude Code

A Claude Code function-hooks plugin that intercepts `/learn-about` locally with
zero main-model turns, runs the shared `context brief --request ... --json` CLI,
displays the Load Receipt directly, and hands the briefing to the model as
hidden command context.

## How briefings reach the model

Claude Code fixes a conversation's system prompt once it has been sent, so a
`prompt.compose` section added mid-session would not reach the model until the
next compaction. Instead:

- **On load:** the `command.run` hook returns the briefing in `context`, a
  message the model reads and the person does not see, added after the receipt.
  Earlier messages and the prompt cache are untouched.
- **Compaction:** once the model has answered a turn after the load, the
  briefing is an ordinary message and compaction may summarize it (the summary
  keeps the saved bundle path for drill-downs). Only a compaction that comes
  before that answer adds the briefing back, as a hidden `$.session.append` row,
  so the model always reads each briefing whole at least once. Subagent
  compactions and precomputed summaries (until installed) are left alone.
- **Subagents:** they never see the briefings; pass what they need in the task.

`/learn-about loaded` lists the briefings loaded in this session, and
`/learn-about clear` forgets them and tells the model to stop treating them as
loaded. Both run before `context`, so neither word can be routed to a topic.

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
claude plugin test skills/learn-about/plugins/claude
prove skills/learn-about/tests/test-learn-about-claude
```

In a live session (with `--plugin-dir` or installed at user scope):

1. Run `/learn-about` — prints the catalog table immediately with zero model
   turns.
1. Send an ordinary prompt first, so the system prompt has been sent.
1. Run `/learn-about ./skills/learn-about` — prints the Load Receipt.
1. Ask about a specific detail in the loaded bundle to confirm the model sees
   it.
1. Load again and run `/compact` before asking anything; ask to confirm the
   briefing was added back after the summary.

## Limits

- **Hooks modules off:** `--bare` and a managed `disableAllHooks` run no hooks
  modules; the regular `learn-about` skill workflow applies there.
- **Clearing:** `/learn-about clear` cannot remove messages already sent; they
  stay in the conversation until it is compacted or cleared.
- **Plugin API version:** Uses the function-hooks API (Claude Code 2.1.299+,
  same as `skills/agent-config/plugins/andon/claude`).
