---
name: rex
description: >-
  Controls the Rex terminal multiplexer (sessions, windows/tabs, split panes,
  reading terminal screens, sending input/keys, running background commands,
  and inspecting connected Rex clients) through the rex CLI. Use when opening
  tabs or splits, running dev servers or test suites in side panes, capturing
  terminal output, typing into interactive sessions, or managing Rex workspaces.
compatibility: Requires the rex CLI (https://www.superlogical.com/rex/docs).
---

# Rex

Rex is a terminal multiplexer and native terminal app (`libghostty` core) whose
sessions, windows (tabs), and blocks (panes) live on a Rex server and are
controlled through the `rex` CLI.

## Live Guide

`rex` ships its own version-matched agent guide inside the binary. Before using
unfamiliar subcommands, flags, or Lua/API automation, read the live guide:

```sh
rex skill show
```

Upgrading the `rex` binary automatically updates `rex skill show`.

## Identifying the Target Session and Pane

- **Inside a Rex terminal:** `$REX_BLOCK` identifies the agent's own pane, and
  most `rex` commands default to the session holding `$REX_BLOCK`. Pass
  `-b "$REX_BLOCK"` when anchoring a split to your own pane, and
  `-s "$REX_BLOCK"` for commands that do not default to the current session
  (`rex events`, `rex client ls`, `rex api call`).
- **Outside a Rex terminal** (no `$REX_BLOCK`): list sessions and panes first
  with `rex ls` and `rex block ls`, then target explicitly with `-s SESSION`,
  `-w WINDOW`, or `-b BLOCK`.
- **Target priority:** a named session/window/pane wins over focus; "the focused
  pane" or "current tab" comes from `rex session inspect SESSION --json`
  (`active_window_id` and `focused_block_id`).

## Common Commands

```sh
rex ls                                              # list sessions
rex block ls                                        # list windows and blocks
rex window new -s SESSION "Label" -- CMD            # open a new tab
rex split -b BLOCK --split=right -- CMD             # split a pane (right|left|above|below)
rex capture -b BLOCK                                # read a pane's screen/scrollback
rex send -b BLOCK 'text' && rex send-key -b BLOCK enter  # send input and press Enter
rex wait -b BLOCK                                   # wait for a command block to finish
```

- `rex send` does **not** append a newline; follow it with
  `rex send-key ... enter` (or pipe input with a trailing newline on stdin).
- Avoid sending keystrokes to panes running interactive TUIs or privileged
  commands (such as `sudo`) unless the user explicitly asked for it.
- Pass `--focus=false` to `rex window new` or `rex split` when starting
  background work (such as a dev server or test watcher) so you do not steal the
  user's focus.

## Optional Session-Start Hooks

For Claude Code and Codex, `rex skill setup` can install session-start hooks
that inject `$REX_BLOCK` context automatically. When this skill is already
managed by `skill`, `rex skill setup` treats the existing skill symlink as
`foreign` and leaves it untouched while installing the hooks.
