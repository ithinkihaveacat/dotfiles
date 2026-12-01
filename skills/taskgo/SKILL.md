---
name: taskgo
description: >-
  Tracks projects and tasks in a private Git-backed control repository of
  Markdown records (STATUS.md, tasks/TASK-XXXXX-*.md, decisions/) through the
  taskgo CLI or MCP tools. Use when the user wants to add, start, update, block,
  close, or hand off a task; asks what to work on next or what is blocked or
  due; mentions a TASK-XXXXX ID, a tracked project, or the control repo; records
  a decision (ADR); or wants a weekly, monthly, or quarterly activity report
  from tracked work. Use at the start and end of work on a tracked project even
  if taskgo is not named.
compatibility: Requires Python 3.11+ (via uv) and git.
---

# taskgo

`taskgo` keeps a private **control repository** of projects, tasks, and
decisions in Markdown. Run `taskgo <command>` (if on `$PATH`) or
`<skill-dir>/scripts/taskgo <command>`. Without a local checkout, use the
`taskgo` MCP tools instead.

- **Root:** `-R DIR` (before the command) → `$TASKGO_ROOT` → repo containing
  `$PWD` → `~/.projects` (`taskgo root` prints it).
- **Offline:** Pass `--offline` (before or on the command) or set
  `AGENT_OFFLINE=1` to skip Git fetch/push.

## Core Rules

1. **Current truth only.** Rewrite files to the new state; never append logs.
   Git keeps the history.
1. **Keep tracker data private.** Never put tracker notes, `Conversation:`
   trailers, or session links in code repos, commits, or PRs.
1. **Links:** Relative Markdown links inside the tracker (never `file://`),
   `~/...` for local checkouts, `https://` elsewhere.
1. **No invented metadata.** Never add `created`, `updated`, or `blocked_since`
   frontmatter, or `Project:`/`Task:` trailers.
1. **One owner per fact.** Link to the
   [owner](references/model.md#where-knowledge-lives) instead of copying.
1. **Follow root `AGENTS.md`.** Its managed block authorises `create`,
   `checkpoint`, `commit`, and `fix` to commit; follow local rules outside it.

## Start and Finish

**Before work:**

1. Run `taskgo handoff <project|TASK_ID>` and read root `AGENTS.md`, project
   `README.md`, and the files it names. (`handoff` rejects finished tasks; hand
   off the project and read closed task files directly.)
1. Load any missing skills named in the handoff note (via your harness, or read
   their `SKILL.md`).
1. For multi-session work, mark it `in-progress` and commit first. Small tasks
   can go straight from `todo` to `done`.

**After work:**

1. Update the task (`--findings`/`--next` while open, or
   `--status done --outcome …` when finished).

1. Move durable facts to `<project>/references/`, the owning code repo, or a
   knowledge skill, and link from the task. Edit `README.md` only if identity,
   map, or rules changed, and `PLAN.md` only if direction changed.

1. Rewrite `## Summary` and `## Next` in `<project>/STATUS.md`.

1. Commit task and `STATUS.md` together:

   ```bash
   taskgo checkpoint TASK-3A91F "feat(compiler): stream manifests" --all \
     --ref compiler@1a2b3c4
   ```

   `checkpoint` syncs `STATUS.md`, formats Markdown, records your session, and
   runs `doctor` on committed files. Use `--all` (or `--path`) for extra
   same-project changes (including `--slug` renames). Keep subjects ≤50 chars
   (Conventional Commits). Multi-project edits need a plain `git commit`; see
   [Workflows](references/workflows.md#plain-git-commit).

1. Leave the project [handoff-ready](references/workflows.md#handoff-ready).

## Task Format

IDs are five hex digits (`TASK-XXXXX`) in `tasks/TASK-XXXXX-<slug>.md` (keep
`--slug` ≤32 chars). States: `todo`, `in-progress`, `blocked`, `done`,
`cancelled`.

Use only the labels and sections below (front-load stakeholder/impact context).
Use `###` for subheadings inside a section—never `##`, which breaks parsing.

```markdown
---
id: TASK-3A91F
status: todo
conversations:
  - <agent>://<conversation-id>
---

# Imperative verb phrase title

**Problem:** Current behaviour and why it matters.
**Cost:** Who pays if undone (include when it sets priority).
**Goal:** (required) What should be true once done.
**Criteria:** (required where definable) Observable end condition.
**Sketch:** Early thinking or pointers.
**Constraints:** Boundaries on the solution.
```

- **While open (`in-progress`/`blocked`):** Add `## Findings` and `## Next`
  across sessions.
- **On completion (`status: done`):** Keep `Problem`, `Cost`, `Goal`, and
  `Criteria`. Clear `Sketch` and `Constraints` (`--sketch "" --constraints ""`).
  Add `## Outcome` (required: verdict per criterion, what shipped, canonical
  URLs, numbers), `## Findings`, and `## Next`.

## STATUS.md

- **`## Summary`:** Current project state for a cold reader (~100 words;
  `doctor` flags >1,200 chars). Rewrite whole each time—delete finished work and
  link to tasks.
  - *Bad:* "Done so far: parser, cache. The server now streams. It now retries."
  - *Good:* "The compiler streams manifests; cold start is open
    ([TASK-3A91F](tasks/TASK-3A91F-cold-start.md)). Nothing is blocked."
- **Generated block (`<!-- taskgo:begin -->` … `<!-- taskgo:end -->`):** Do not
  edit; `taskgo sync` and commit commands refresh it.
- **`## Next`:** The next few concrete actions, not a backlog.

## Gotchas

- **80-column rewrap:** `update`, `sync`, and `edit` rewrap Markdown at 80
  columns. Re-read a file before exact-text edits.
- **Session URIs:** Known harness env vars are read automatically. Pass
  `--conv <agent>://<id>` (full URI, not bare ID) only when none is exported, or
  on `update` for extra tasks in one `checkpoint`.
- **Scheduling fields:** Most tasks need none of `blocked_by`, `wait_for`,
  `due`, or `stale_after`. Read
  [Scheduling Fields](references/model.md#scheduling-fields) first (`blocked_by`
  goes on the held task).

## Common Commands

| Command                                     | Use                                  |
| ------------------------------------------- | ------------------------------------ |
| `taskgo handoff PROJECT\|TASK_ID`           | Onboarding note: files and skills    |
| `taskgo status [PROJECT\|TASK_ID]`          | Current state of a task or project   |
| `taskgo list [PROJECT] --state ready`       | Tasks ready to start                 |
| `taskgo create PROJECT TITLE --goal …`      | Create task and commit               |
| `taskgo update TASK --status … --outcome …` | Update state or sections             |
| `taskgo edit PATH --old … --new …`          | Exact-text edit (validates/formats)  |
| `taskgo checkpoint TASK SUBJECT [--all]`    | Guarded single-task commit (no `-m`) |
| `taskgo commit SUBJECT`                     | Commit staged files in one project   |
| `taskgo sync` / `taskgo doctor [PROJECT]`   | Refresh `STATUS.md` / check health   |

See [Command index](references/command-index.md) or `taskgo <command> --help`
for all commands and flags.

## Reference Material

| Read                                               | When                                                         |
| -------------------------------------------------- | ------------------------------------------------------------ |
| [Command index](references/command-index.md)       | Commands or flags not listed above                           |
| [Model](references/model.md)                       | Where facts live, project READMEs, ADRs, scheduling fields   |
| [Workflows](references/workflows.md)               | Multi-project `git commit`, merges, handoff, session tracing |
| [Change sets](references/change-sets.md)           | `taskgo apply` JSON, `edit` rules, MCP writes                |
| [Activity reports](references/activity-reports.md) | Weekly, monthly, or quarterly summaries                      |
| [Task export](references/export.md)                | Delegating to a worker without tracker access                |
| [MCP server](references/mcp.md)                    | Running, debugging, or changing `taskgo mcp`                 |
