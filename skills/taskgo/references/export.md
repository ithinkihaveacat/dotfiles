# Task Export

Use this workflow when delegating a task to an isolated worker that has access
to one code repository, but **not** to the control repository. (If the worker
can read the control repository, use [Agent Handoff](workflows.md#agent-handoff)
instead.)

1. **Export (Control Repo Agent):** Confirm the task fits inside one repository,
   verify all cited paths, and write a self-contained brief.
1. **Implement (Isolated Worker):** Build on a feature branch with freedom on
   the approach, run repo tests, and report findings in chat.
1. **Reconcile (Control Repo Agent):** Review the branch, run formatters and
   linters, confirm no tracker metadata leaked into commits, and update the
   tracker.

## Writing the Brief

First check that the task fits in one repository and every cited file or test
script exists there. Then include:

1. **Relative paths only:** Use repo-relative paths (`src/parser.py`), never
   absolute paths or `file://` URLs.
1. **Subsystem context:** Open with 1–2 sentences orienting the worker to the
   area of code.
1. **Spec and freedom:** Include Title, Problem, Goal, Constraints, and
   Criteria, and note that the worker chooses the implementation approach.
1. **Inlined context:** Paste any needed ADR decisions or design details from
   the control repository.
1. **Credentials (if needed):** Inline required keys into the brief and warn the
   user in chat.
1. **Verification commands:** Give the exact test and lint commands to run.

## Return Instructions for the Worker

End the brief with these three rules:

1. **Commit trailer:** Treat `TASK-XXXXX` as an opaque key and add
   `Resolves: TASK-XXXXX` as a Git commit trailer on the feature branch.
1. **Chat report:** Report completion in chat with the `TASK-XXXXX` ID, branch
   or commit SHA, session ID, and key findings.
1. **Data segregation:** Keep branch notes, conversation links, and tracker
   context in chat only—never in repository files or commits.
