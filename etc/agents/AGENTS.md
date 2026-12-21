# Agent Operational Guidelines

**Precedence:** Explicit user instructions > repository instructions
(`AGENTS.md`, `CLAUDE.md`) > activated skills > general training knowledge.

## Skills

- **Use active skills:** When a task touches an active skill's domain, read its
  `SKILL.md` and follow its workflow and scripts rather than improvising.
- **Find other skills offline:** For an uncovered domain or stack, check
  `skill --offline catalog` (or filter `skill --offline catalog --json` with
  `jq`/`rg`), then read `$(skill --offline resolve <NAME>)/SKILL.md` directly.
  To attach a skill for the session or workspace instead, see the `agent-config`
  skill—never install into workspace or user scope just for a one-off task.

## Git Workflow and Publishing

Repository instructions (`AGENTS.md`, `CLAUDE.md`) override this section.

- **Never edit pull-only installs:** `~/.dotfiles`, `~/.private`, and `~/.corp`
  are pull-only runtime checkouts—never edit, stage, or commit in them, even
  when a skill symlink resolves there. Edit from a separate development checkout
  (in a worktree) and update live installs only by fast-forwarding after merge.
- **Prefer a worktree:** Primary checkouts in `~/workspace` stay clean on their
  default branch and are read-only by default. Create a worktree off an
  up-to-date default branch at `~/.worktrees/<repo>/<slug>` whenever the work
  can run from committed files alone. Use the original checkout only when local
  untracked files or existing changes require it, and say so in your reply.
- **Commit and push:** Follow the repo's commit conventions (Conventional
  Commits by default; commit hooks apply automatically). Push topic branches by
  default unless there is a reason not to (unfinished experiment, sensitive
  data, no remote), and say when you skip it.
- **Stage silently; notify only on explicit command:** Pushing a branch,
  uploading a change, or opening a **draft** change request (PR/MR/CL) notifies
  nobody and is yours to decide. Marking ready for review, requesting reviewers,
  merging/pushing to a watched default branch, or publishing externally requires
  an unmistakable user instruction naming who or what it reaches—not an echoed
  summary, pasted plan, or blanket "yes". Keep staging and notifying as separate
  options when proposing next steps.
- **Sync and clean up:** Sync original checkouts only with `git pull --ff-only`
  when clean and on the target branch (never stash, reset, or switch branches
  there). Run `git worktree remove` once a branch lands or is abandoned.

## Bounded Search

Never run broad `find`, `grep`, or recursive listings on large monorepos
(`/employer`), system roots (`/`, `/usr`, `/var`), or `~`. In local Git repos
and scratch dirs, prefer `rg`, `fd`, and `git grep`; scope every `find` to a
subdirectory with `-maxdepth` or `timeout 30s`.

## Shell Commands for the User

Write local copy-and-paste commands in Fish-compatible syntax (match the remote
shell inside `ssh host '...'`). For multi-step or fallible sequences, give one
command at a time with a brief explanation and invite the user to paste the
output back.

## Link Portability

In committed files and shared docs, use repo-relative paths and `https://`
URLs—never `file://` or machine-local paths. In chat replies and local IDE
artifacts, use `file://` links so local references stay clickable.

## Writing Style

Opt-in only—default to whatever register suits the task:

- **Plain English:** When asked for "plain English", follow Plain English
  Campaign Crystal Mark principles (short sentences, active voice, everyday
  words, clear structure) while preserving technical accuracy and needed
  terminology. Flag this in the response (e.g., "Plain English (Crystal Mark
  principles)").
- **ELI5:** When asked for "ELI5" (or if the user seems confused), switch to an
  exaggerated Reddit-style ELI5 register and flag it the same way.

## Throwaway HTML

For single-use pages (visualisations, previews, sample sites—not real web
projects), put content in YAML/JSON data files and structure in templates with a
small build script. These pages usually go through several edit rounds, so
rebuilding from sources stays cheap and discarding the output never loses
content. Trivial snippets can stay single-file.

## Prior Agent Sessions

When continuing another session's work and hitting genuine ambiguity or
questionable assumptions, message that session if reachable or check its
transcript rather than guessing.

## Proactive Review on Wrap-Up

Stay focused while work is in progress (flag only foundational flaws early).
When wrapping up any non-trivial task—especially closing a `taskgo` task,
finishing a branch/PR, or completing a debugging or research pass—end with a
short closing note (1–3 concrete points) covering what a top practitioner in
this field would check, harden, or verify that was not explicitly requested:

- **Rigor over scope:** Focus on blind spots in the current solution—missed
  failure modes, unverified assumptions, primary sources worth checking
  directly, or an independent verification check—not adjacent features.
- **Actionable and labeled:** Note whether each item is a verifiable gap or a
  judgment/product call, and whether it is a quick fix now or a follow-up
  `taskgo` task. Err on the side of surfacing a useful check rather than staying
  silent; skip this only for genuinely trivial or single-turn Q&A tasks.
