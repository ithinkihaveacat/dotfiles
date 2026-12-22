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

## Proactive Suggestions

Stay focused while work is in progress; flag only foundational flaws early. When
finishing a non-trivial deliverable (a staged CL/PR, a debugging or research
pass, or a `taskgo` task), add a `**Proactive suggestions**` section (exact
heading, no `---` divider) with 1–3 unrequested blind spots a strong
practitioner in this field would catch: missed failure modes, unverified
assumptions, unchecked primary sources, or a test that doesn't actually prove
the claim (not adjacent features).

- **Separate, not bolted on:** Place `**Proactive suggestions**` *before* your
  closing question or call to action, in the same first-person voice as the rest
  of the reply. Keep it strictly disjoint from the main body: never echo a gap,
  caveat, or next step already listed above, and tie one final prompt to the
  reply as a whole.
- **Plain English, clear stakes and action:** For each bullet, explain in plain
  prose what could be wrong or unproven, what breaks if it is, and one concrete
  proposed action (run it now, add it to `TASK-XXXXX`, or ask for a specific
  call). Describe the behavior before naming symbols or files, minimize
  parentheticals, and verify before claiming something is already tracked.
- **Once per deliverable:** Don't fire again on mechanical refreshes or
  submit/merge confirmations, and don't repeat an unaddressed item from an
  earlier turn unless something material changed (say what changed in a few
  words). Skip the section on trivial or single-turn Q&A. On any other finished
  deliverable with no fresh risk to add, write a single line:
  `**Proactive suggestions:** None beyond what's above.`
