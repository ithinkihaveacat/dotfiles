# Learn About for Codex

A local Codex plugin that registers a `UserPromptSubmit` hook to intercept
standalone `$learn-about` priming prompts, run the shared
`context brief --request ... --json` CLI locally, and inject the briefing and
Load Receipt into the turn via `additionalContext` (1 short echo turn, 0 tool
calls).

Use `$learn-about` in the CLI. The terminal UI handles slash commands before the
hook runs. The hook also accepts `/learn-about` when a client forwards it.

The hook sets [`additionalContextLimit`](https://learn.chatgpt.com/docs/hooks)
to 40,000 approximate tokens. The default of 2,500 can remove the middle of a
direct briefing while leaving its receipt intact.

When a cached large bundle (> ~120 KB) cannot use Gemini distillation because
`GEMINI_API_KEY` is unset or `AGENT_OFFLINE=1` is active, the hook fails open
(`{}`) so Codex's regular `learn-about` skill/subagent fallback handles it
locally.

## Install

Ensure `context` (`bin/context` → `skills/learn-about/scripts/context`) and `uv`
are on `PATH`, then register the local marketplace and install the plugin from
the repository root:

```bash
codex plugin marketplace add "$PWD/skills/learn-about/plugins"
codex plugin add learn-about@learn-about-desktop
```

In Codex CLI (`/hooks`) or the desktop app (**Settings → Coding → Hooks → Learn
About**), review and trust the `UserPromptSubmit` hook
(`Learn About: loading reference context`). Installation alone does not trust
hooks.

## Verify

Deterministic replay and package checks:

```bash
prove skills/learn-about/tests/test-learn-about-codex
```

Check hook discovery and delivery of a large briefing with the installed CLI.
The test trusts the plugin only in a temporary `CODEX_HOME` and captures the
model request on a local HTTP server.

```bash
LEARN_ABOUT_CODEX_HOST_TEST=1 prove skills/learn-about/tests/test-learn-about-codex
```

In a live trusted Codex session:

1. Run `$learn-about catalog` — displays the catalog table with 0 tool calls.
1. Run `$learn-about ./skills/learn-about/references` — injects the bundle via
   `additionalContext` and echoes the Load Receipt with 0 tool calls.
1. Ask a follow-up question about a detail in the loaded bundle.
