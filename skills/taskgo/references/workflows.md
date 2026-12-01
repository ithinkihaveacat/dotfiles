# Commits, Handoff, and Sessions

Read this when a change cannot use the guarded commit commands, when handing
work to another agent, or when tracing sessions in Git. Everyday steps are in
[SKILL.md](../SKILL.md).

## Commit Authority

A control repository whose committed root `AGENTS.md` declares `taskgo` grants
standing authority for guarded commits (`create`, `checkpoint`, `commit`, `fix`,
and MCP writes). `taskgo` manages only the block between `<!-- taskgo:begin -->`
and `<!-- taskgo:end -->`; everything outside it is local policy.

- **Commit real state only.** If the user passes `--no-commit`, or the first
  `AGENTS.md` is not yet committed, leave changes uncommitted. Never fake
  retrospective commits.
- **Never rewrite artifact repository history.**
- **Subjects and bodies:** Use Conventional Commits (`type(scope): description`)
  scoped to the project, at most 50 characters total. Wrap bodies at 72 columns
  and link code commits with `--ref repo@sha`.

### Plain `git commit`

Use guarded commands whenever you can—they format Markdown, sync `STATUS.md`,
run `doctor`, and add trailers. Use a plain `git commit` when a change spans
multiple projects, because `checkpoint` and `commit` refuse multi-project edits:

- Moving a task between projects.
- Renaming, merging, or deleting a project.
- Repo-wide restructuring.

Steps:

1. Run `taskgo doctor`, then `taskgo fix --no-commit` to repair IDs, generated
   blocks, and formatting without making an unattributed commit.
1. Stage only the affected paths. Use a Conventional Commits subject and a
   `Conversation: <agent>://<id>` trailer.
1. Ask the user before committing when practical; otherwise report afterwards
   what you committed and why guarded commands could not do it.

### Branches and Merges

Branches and worktrees work fine for parallel work. Resolve merge conflicts to
one clean current state; rewrite `STATUS.md` freely. Run `taskgo doctor` after a
merge to catch duplicate task IDs. Avoid squash merges when intermediate task
state transitions matter.

### Remote Sync

When the checkout and `.git/` are writable, both read and write commands lock
`.git/taskgo.lock`, fetch `@{u}`, and fast-forward or rebase when behind;
committing commands also push. Pass `--offline` (or set `AGENT_OFFLINE=1`) to
skip remote sync. Read-only commands (`list`, `status`, `doctor`) work on
read-only mounts.

## Agent Handoff

Run `taskgo handoff TASK_ID` to hand work to an agent that can read the control
repository. (`taskgo handoff PROJECT` lists active and ready tasks without
picking one. For an isolated worker without tracker access, use a
[task export](export.md) instead.)

- **Pick the task yourself:** Check `taskgo list PROJECT --state ready` and
  `STATUS.md` `## Next`.
- **Pass the note unchanged:** It prints the task summary, files to read, and
  required skills to stdout; readiness warnings go to stderr.
- **Fix `[WARN]` and `[FAIL]` first:** If a handoff needs extra explanation, fix
  the tracker files instead of padding the note.
- **Include in your final reply:** When stopping with a clear next task, leave
  the repo handoff-ready and paste the handoff note in chat (never commit it).
- **`--json`:** Outputs the structured payload used by the MCP `handoff` tool
  (inlined files, `AGENTS.md`, `skills`, `MCP_GUIDE`, and task queues).

### Handoff-Ready

A project is handoff-ready when a new reader can resume without reading your
chat:

1. **Tracker:** Current state, findings, decisions, and next actions are in the
   task, `STATUS.md`, or `PLAN.md` (or linked from there). Sessions are in
   commit trailers and task `conversations`.
1. **Artifacts:** Tracker claims match the real state of the code or systems.

## Session Attribution

`create`, `checkpoint`, and `commit` record your session in task `conversations`
and a `Conversation:` commit trailer. Known harness variables (such as
`CLAUDE_CODE_SESSION_ID` or `CODEX_SESSION_ID`) are detected automatically. For
other agents, pass `--conv <scheme>://<id>` (any URI, including a chat URL).

Trace sessions in Git:

```bash
# Commits made in one session
git log --grep='Conversation:.*<conversation-id>'

# Commits for one task, with session URIs
git log --grep='TASK-XXXXX' --format='%h %s %(trailers:key=Conversation,valueonly)'
```
