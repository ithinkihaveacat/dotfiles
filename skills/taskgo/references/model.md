# taskgo Model

Read this when deciding where a file or fact belongs, creating or restructuring
a project, writing a project `README.md` or ADR, or setting scheduling fields
(`blocked_by`, `wait_for`, `due`, `stale_after`).

## Control and Artifact Repositories

A **control repository** (tracker) holds private tasks, plans, decisions, and
working notes for one or more **artifact repositories**. Artifact repositories
hold code, libraries, and tests; their commits never carry tracker metadata. Do
not check large clones or heavy binaries into the control repository—link or
fetch them on demand.

A **system project** tracks something you operate (machines, services, a
household) instead of code. Its durable facts live in a **knowledge skill**,
which plays the role of the artifact repository. Update that skill when a task
changes the system, cite its commit in `--ref`, and name the skill in the
project `README.md` instead of copying its facts.

Projects start small (`README.md`, `STATUS.md`, `tasks/`) and add folders only
when needed. To create a new project:

- **Local checkout:** Create `<project>/README.md` and `STATUS.md` (or use
  `taskgo apply`).
- **MCP or `taskgo apply`:** Run `create` with `kind: "project"` before writing
  files or creating tasks.

## Directory Layout

```text
AGENTS.md          # taskgo-managed block plus repo-wide local policy
README.md          # optional landing page (frontmatter may set timezone:)
<project>/
  README.md        # identity, map, standing rules (frontmatter: skills, etc.)
  STATUS.md        # current state, generated task block, next actions
  PLAN.md          # intended route forward (optional)
  tasks/           # one file per task (completed tasks stay here)
  decisions/       # Nygard-style ADRs for private or cross-repo decisions
  references/      # durable topic notes, playbooks, domain syntheses
  scripts/         # repeatable project helpers (no skill-packaging bar)
  results/         # raw run logs, benchmark telemetry, audit outputs
  docs/            # authored specs or guides (if not hosted elsewhere)
  reports/         # authored reports, bugreports/, or reviews/
```

Other folders (`bugreports/`, `reviews/`, `data/`, `dist/`) are fine—just list
them in the project `README.md` map. (`PROJECT.md` is a legacy fallback for
`README.md`.)

## Where Knowledge Lives

Each fact has **one owner**; everywhere else links to it. Pick the owner by who
needs it and how often it changes (`README.md` over months, `PLAN.md` over
weeks, `STATUS.md` nearly every commit):

| Kind of fact                                 | Owner                                               |
| -------------------------------------------- | --------------------------------------------------- |
| Code design, build steps, code-level ADRs    | Artifact repository                                 |
| System, account, person, or place facts      | Knowledge skill                                     |
| Authored reports, specs, guides, reviews     | External canonical copy, or `docs/` / `reports/`    |
| Repeatable project scripts and queries       | `<project>/scripts/` (or a skill once shared)       |
| Why the project exists, scope, map, rules    | Project `README.md`                                 |
| Reasoning behind private or cross-repo rules | Project `decisions/`                                |
| Intended direction                           | `PLAN.md`                                           |
| Current situation and next actions           | `STATUS.md`                                         |
| A unit of work, its outcome, and findings    | `tasks/`                                            |
| Cross-task domain notes and playbooks        | `<project>/references/`, linked from `README.md`    |
| Run evidence and benchmark outputs           | `<project>/results/`                                |
| Repo-wide policy (timezone, reports, env)    | Root `AGENTS.md`, outside the managed block         |
| What changed, when, and why                  | Git history (commit prose, `Ref:`, `Conversation:`) |

**Handling drift:**

- **Repair as you go:** When you edit a file, replace copied facts with links to
  their owner.
- **The artifact wins:** If a tracker note disagrees with live code or systems,
  the note is wrong.
- **Declare exceptions:** Keep an in-repo `TODO.md` or custom folder if it works
  better—just document what is canonical in the project `README.md` map.

### Maintaining `references/`

Fold durable findings out of a task's `## Findings` into `<project>/references/`
once another task will need them, leaving a short summary and link in the closed
task. Link every reference file from the `README.md` map. Keep observations,
interpretations, and untested proposals separate, and date observations when age
matters.

Reference files are plain Markdown by default. Add optional YAML frontmatter
only when a page has a real shelf life, uncheckable external sources, or is
being retired:

- `status`: `draft`, `stable` (default), or `deprecated`.
- `superseded_by`: relative path or URL when `status: deprecated`. Keep the old
  file in place with a short top note so links from closed tasks stay valid.
- `stale_after`: `YYYY-MM-DD` review date for time-bounded content (omit rather
  than guessing).
- `sources`: list of `{ id, resource, title }` paired with `[^id]` footnotes for
  claims that cannot be verified against live code or systems.

## Project `README.md`

A project `README.md` records your private stewardship—things true because this
project exists, not public code docs. It covers three things:

- **Identity:** Why the project exists, who it serves, and what is in or out of
  scope.
- **Map:** Where everything lives (repos, checkouts, deploys, `references/`,
  `scripts/`, related projects, and knowledge skills) with one-line summaries
  and which source is canonical.
- **Standing rules:** Long-lived constraints (data safety, spend limits,
  publication boundaries), linked to ADRs when present.

*Litmus test:* If a sentence will not still be true after five more tasks, move
it to `STATUS.md`, `PLAN.md`, or a task.

Optional frontmatter: `skills:` lists catalog skill names (`taskgo skills`
prints them, `handoff` carries them, `doctor` warns on unknown names). A
`**Domain / Stakeholders:**` line helps group work in
[activity reports](activity-reports.md).

```markdown
---
skills:
  - <skill needed for this project>
---

# Project Name

One or two sentences on what the project is and why it exists.

## Scope

In scope, and explicitly out of scope.

## Map

- Repository: <https://github.com/owner/repo>; checkout: `~/workspace/repo`
- Host details: the `<knowledge-skill>` skill
- Notes: [`references/topic.md`](references/topic.md) — one-line summary
- Backlog: this tracker owns <X>; in-repo `TODO.md` owns <Y>

## Constraints

- Standing rule ([ADR](decisions/001-rule.md)).
```

## ADR Lifecycle

Keep Nygard-style ADRs in `<project>/decisions/NNN-slug.md` with `## Status`,
`## Context`, `## Decision`, and `## Consequences` (commit with `commit` or
`checkpoint --all`).

- **Do not rewrite history:** Edit an accepted ADR only for typos, status
  updates, broken links, or implementation notes—never to change its decision.
- **Superseding:** In the *new* ADR's frontmatter, add
  `supersedes: [001-old-decision.md]` (filename, stem, or number). In the *old*
  ADR's `## Status`, add `Superseded by [004-new.md](004-new.md)`.
- **Sync and checks:** `taskgo sync` lists only active ADRs in `STATUS.md`.
  `taskgo doctor` checks `supersedes` targets, cycles, broken links, and active
  ADRs that cite superseded ones (old links inside superseded ADRs are exempt).

## Scheduling Fields

Most tasks need none of these. Use them only when something outside the task
controls when it can start or finish:

```yaml
blocked_by: [TASK-1627D]
wait_for: [issue/123, 2026-10-13]
due: 2026-10-15
stale_after: 2026-11-01
```

- **`blocked_by`:** Other `TASK-XXXXX` IDs only. Put it on the task that is
  *held*, never on the blocker. Remove it once `doctor` flags the blocker as
  resolved (or re-plan if cancelled).
- **`wait_for`:** External or time gates that keep a task off the ready list.
  Use a typed gate when one fits: ISO date (`YYYY-MM-DD`), issue ref
  (`issue/123`, `gh:owner/repo#12`), handle (`@reviewer`), or `http(s)` URL.
  Otherwise write a single line of plain text. `taskgo triage` resolves dates
  and polls `gh:` issues; remove other gates manually when cleared.
- **`due`:** A committed deadline. `triage` flags overdue and due-soon (≤48 h)
  tasks; `list --state ready` sorts near deadlines first.
- **`stale_after`:** A relevance cutoff on a task or `references/*.md` file.
  After this date, `triage` surfaces it for review.

Run `taskgo triage [PROJECT]` to see due, unblocked, or stale items (`doctor`
stays time-independent and prints only an `[INFO]` count). A task with an
unresolved `blocked_by` or `wait_for` stays off the ready list whether its
status is `todo` or `blocked`. Use `--add-blocked-by`, `--remove-blocked-by`,
`--add-wait-for`, `--remove-wait-for`, `--set-wait-for`, `--due`, and
`--stale-after` on `create`/`update`. Run `taskgo schema` for the full field
list.

**Dates** are calendar days without a timezone. "Today" is resolved from:
`TASKGO_TODAY=YYYY-MM-DD` → `timezone:` in root `README.md` frontmatter (e.g.,
`Europe/London`) → machine local date. Set `timezone:` in root `README.md` so
UTC cloud sessions match local ones.
