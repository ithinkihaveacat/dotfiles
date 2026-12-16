---
name: skill-authoring
description: >-
  Guidelines and structural standards for authoring, reviewing, and reorganizing
  Agent Skills (SKILL.md files, reference documents, and bundled scripts):
  workflow skills, criterion skills, and knowledge skills. Use when creating,
  refactoring, auditing, or reorganizing an agent skill or writing skill
  reference docs.
---

# Agent Skill Authoring Guidelines

This skill covers authoring, refactoring, and reviewing Agent Skills (`SKILL.md`
files, accompanying `references/` documents, and bundled `scripts/`).

It clarifies and expands on the canonical Agent Skills specification and
authoring documentation at [agentskills.io](https://agentskills.io/); it is not
intended to conflict with it, and you do not need to read `agentskills.io` to
follow this guide. If an unintentional discrepancy arises, prefer
`agentskills.io` unless a deliberate practical amendment is explicitly noted
here.

## Skill Taxonomy

Skills fall into three types. Load the reference guide that matches the skill
you are working on:

<!-- markdownlint-disable MD013 -->

| Skill Type                                             | Purpose                                                                                                            | Shared rules below apply?                    |
| :----------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------- | :------------------------------------------- |
| **[Workflow Skills](references/workflow-skills.md)**   | Teach an agent how to perform a class of task or operate a tool: procedures, decision rules, and bundled scripts.  | Yes (full shared rules)                      |
| **[Criterion Skills](references/criterion-skills.md)** | Define a verifiable quality or engineering bar an app or system should satisfy, how to check it, and how to build. | Yes (full shared rules)                      |
| **[Knowledge Skills](references/knowledge-skills.md)** | Record current facts about particular systems, accounts, people, and places the owner operates or deals with.      | Bundled scripts only (personal/non-portable) |

<!-- markdownlint-enable MD013 -->

## Shared Rules for Reusable Skills

The sections below apply to all reusable skills—both **workflow skills** and
**criterion skills**—and to scripts bundled inside **knowledge skills**.

### What Belongs in a Reusable Skill

A reusable skill competes with what frontier models (and their near-equivalent
distilled variants) already know from pretraining, public docs, and `--help`.
Target only that tier, and keep only what a frontier model cannot readily
discover or routinely gets wrong:

<!-- markdownlint-disable MD013 -->

| Belongs here                                                                       | Omit                                              |
| ---------------------------------------------------------------------------------- | ------------------------------------------------- |
| Undocumented flags, log tags, service dumps, or wire formats                       | Standard language, library, or CLI usage          |
| False-assumption traps where neighboring-platform intuition misleads               | Options or schemas visible in `--help`            |
| Setups where happy-path checks mask a broken underlying path                       | Generic best practices and textbook hygiene       |
| Probes or defaults that alter state under test or drop evidence                    | Error messages that already explain their fix     |
| Canonical doc snippets that break common states (cold start, logged out, minified) | Workarounds only needed by weaker or older models |
| Recipes that save heavy trial-and-error or stop a model from guessing              | Step-by-step walkthroughs of routine workflows    |

<!-- markdownlint-enable MD013 -->

- **Test your intuition:** When distilling an audit, postmortem, or bug fix,
  check that an unprimed frontier model (without the skill or leading keywords)
  actually hits the gap or spends real effort rediscovering it. A quick prompt
  on a realistic symptom or small fixture is usually enough; scale up to paired
  with/without-skill evals when tuning a larger skill. If the baseline already
  handles it cleanly, leave it out.
- **Calibrate degrees of freedom:** Match instruction specificity to task
  fragility: reserve exact commands for fragile or destructive operations, and
  use clear guidelines and rationale where multiple approaches are valid.

### Skill Independence & Decoupling

Design every reusable skill so a user can pick and install it independently
without needing to track down other skills from your personal collection:

- **No Sibling Skill Dependencies:** Do not mandate or cross-reference other
  skills from your own personal repository, or assume their `scripts/` are
  installed.
  - **Shared Catalog Exception:** Public skills may reference widely available
    public or third-party skills, and organization-internal skills may reference
    shared, organization-wide skills (e.g., via canonical registry names or
    shared monorepo paths) that any colleague in that environment can resolve.
  - **Strictly Personal Skills:** Bespoke skills intended solely for the
    author's own workstation (that others will never pick and install on their
    own) are exempt from standalone portability rules.
- **No Relative Skill Paths:** Do not link across skill directories using
  relative Markdown paths (e.g., `../other-skill/SKILL.md` or
  `skills/other-skill/SKILL.md`). When skills are distributed individually or
  loaded in different catalog layouts, these links break.
- **No Path Assumptions:** Never assume that another skill's `scripts/`
  directory is present in the current working directory, relative path, or
  `PATH` (e.g., calling `scripts/adb-tile-add` from inside a different skill).
- **No Hardcoded Overlay Paths:** Never hardcode paths to personal repository
  overlay structures (e.g., `~/.dotfiles/skills/...`, `~/.corp/skills/...`, or
  `~/.private/skills/...`). Always resolve skill resources dynamically relative
  to `SKILL.md` or the script's own location.

### Capability-First Authoring & Exemplar Mentions

Skills often operate in ecosystems where complementary tools or helper scripts
exist. Reconcile independence with helpfulness by describing required actions in
terms of **generic system capabilities, standard CLI primitives, and functional
requirements**:

1. **Primary Requirement (Capability):** State the functional objective clearly
   using standard, ubiquitous tools or system binaries (e.g., `adb`, `git`,
   `curl`, `python3`, `bash`).
1. **Exemplar Suggestion (Non-Binding Example):** Mention specialized helper
   scripts or tools as *illustrative examples* of the required capability, using
   flexible/conditional language so the agent recognizes them if available in
   its loaded workspace context.

### Generalizing from Tasks & Evaluations (Anti-Overfitting)

Skills are frequently extracted from hands-on tasks or refined against benchmark
evaluations. A skill must teach how to approach a *class of problems* across any
repository, not how to pass a specific test case:

- **Never Leak Task Framing, Grader Mechanics, or Fixture Literals:** Write for
  ongoing development in any codebase, not for finishing an assignment. Omit
  *"before completing the task"* cleanup steps, grader heuristics
  (`stddev > 0`), sandbox quirks (`Container $HOME is read-only`), and
  fixture-specific literals (hardcoded hex colors, initials, or bespoke asset
  scripts).
- **Keep Project Quirks Conditional & Avoid Cherry-Picked API Lists:** Frame
  unusual fixture configurations (`android.builtInKotlin=false`, `src/debug/`
  file moves) conditionally (`If a project configures X...`) or in
  Troubleshooting rather than as mandatory workflow steps, and state
  package-level API rules rather than labeling the few symbols used by benchmark
  tasks as "Essential".
- **Explain API Asymmetries Once Instead of Repeating `ALWAYS`/`NEVER` Bans:**
  When models repeatedly hallucinate an API call or import, explain the
  underlying design or asymmetry once in the relevant reference section rather
  than scattering repeated all-caps `NEVER`/`MUST` warnings across the skill.
- **Fix Flawed Evaluations Rather Than Polluting the Skill:** Keep the skill
  general even if narrow, overfitted hints score higher on a benchmark. If
  removing a task-specific hint causes a severe regression, clarify the general
  domain concept or fix the benchmark task/assertion itself.

### Empirical Claims, Approximate Figures & External Evidence Logging

When direct empirical research, benchmarks, code audits, or document reviews
inform a skill update, separate the **actionable engineering facts** that belong
in the skill from the **raw experimental evidence** that backs them (these rules
apply equally to `SKILL.md` and to all `references/` files; exact raw tables
belong in external persistent storage):

- **State Concrete Engineering Facts Directly in the Skill:** Write the skill
  around clear decision rules, mechanisms, and practical guidelines rather than
  narrating how an experiment was run. Briefly hinting at the empirical basis
  (for example, *"in repeated benchmark runs"* or *"observed in kernel suspend
  traces"*) helps ground the rule without turning the skill into a lab report.
- **Use Approximate, Outward-Rounded Performance Figures:** Avoid packing
  `SKILL.md` or `references/` with hyper-specific measurement ranges or
  estimator comparisons (prefer *"batching writes cut write latency by roughly
  70–80% in one benchmark"* over *"cuts write latency from 142.38 ms to
  31.14–38.92 ms, with -64.2% to -71.8% on fsync calls"*). An additional
  sub-metric figure is appropriate when it is the shortest way to prevent a
  misreading of the headline (for example, noting that a 50% cache-hit gain
  translates to only a `~5%` reduction in end-to-end request latency).
- **Approximate Faithfully (Round Outward and Keep Meaning-Changing
  Qualifiers):** Round outward so the stated range still encloses what was
  measured, and never shift or narrow it (`62–71%` rounds to `"roughly 60–75%"`,
  never `"65–70%"`). Keep any qualifier that changes how a reader would act:
  sample size (*"in a single cold-cache benchmark"*), conditions that differ
  from production use (*"on an in-memory dataset"*), and what was not measured.
- **Label Projections and Mechanisms Under Study:** Causal mechanisms under
  active study and model-based projections are permitted when explicitly labeled
  (*"model estimate"*, *"projected"*, *"under investigation"*) and kept distinct
  from direct measurements.
- **Record Detailed Sourcing Externally When Available:** When a skill change is
  backed by substantial direct research or benchmarks—and an associated project
  tracker, benchmark repository, or commit log exists—record the full
  methodology, raw data, exact numbers, and commit/artifact trail there so any
  claim can be reconstructed from the skill, git history, and project records.
  Do not treat this as a prerequisite for lightweight observations, and never
  hardcode links to private tracker paths inside a reusable skill.

### Supporting Files & Subagent Prompts

Structure supporting files for progressive disclosure without multi-hop
indirection or audience confusion:

- **Keep references one level deep from `SKILL.md`:** Link every reference,
  asset, or prompt file directly from `SKILL.md` with a short note on when to
  load it. Avoid nested subdirectories inside `references/` (such as
  `references/<subdir>/`) and thin wrapper files that exist only to point to
  another file—models routinely preview multi-hop chains only partially.
- **Separate delegated prompts from orchestration instructions:** When a skill
  delegates work to a fresh subagent or independent reviewer, keep the
  subagent's criteria in a pure, standalone file (for example, under a top-level
  `rubrics/` or `assets/` directory) and keep the shared delegation or
  verification-gate protocol once in `SKILL.md`. Mixing orchestration prose into
  a reviewer rubric risks recursive delegation and duplicates boilerplate across
  workflows.
- **Name prompt files by role, not step number:** Prefer role-based names such
  as `rubrics/correctness-review.md` over workflow-step fragments like
  `pass3.md`, and avoid redundant template placeholders when a runner already
  supplies target metadata so the file reads cleanly both directly and when
  hydrated by a tool.

### Bundled Scripts & Generated Command Indexes

When a skill bundles executable utilities or helper tools in `scripts/`:

1. **Document Both `$PATH` and `<skill-dir>` Invocation (Practical Amendment to
   `agentskills.io`):** The `agentskills.io` guide on
   [using scripts](https://agentskills.io/skill-creation/using-scripts) shows
   CWD-relative invocations such as `scripts/validate.sh`, assuming the agent
   runs commands from the skill directory root. Many agent harnesses run shell
   commands from the user's workspace root instead. Never assume a bundled
   script is reachable at `./scripts/` in the current working directory:
   document both `$PATH` execution (e.g., `taskgo <cmd>`) and dynamic anchor
   resolution (`<skill-dir>/scripts/<tool> <cmd>`, where `<skill-dir>` is the
   directory containing `SKILL.md`).

1. **Keep `SKILL.md` Lean:** Do not copy flag tables, exhaustive options, or
   multi-page `--help` text into `SKILL.md`. Give a one-line invocation shape
   per tool, state the non-obvious gotchas, and tell the agent to run
   `<tool> --help` for full details.

1. **Use `references/command-index.md` Selectively:** Only add a generated
   `references/command-index.md` when a skill bundles multiple tools or may run
   in permission-gated harnesses where executing `--help` is blocked. In those
   cases, it acts as a read-only `grep` fallback rather than a file to load in
   full. Skip it for simple or single-script skills. When you include one, embed
   auto-generated `--help` blocks delimited by marker comments:

   ```markdown
   <!-- generated: ../scripts/<script-name> --help -->
   (generated block)
   <!-- /generated -->
   ```

1. **Regenerate Rather Than Hand-Editing:** Never edit generated `--help` blocks
   by hand; refresh them from each script's `usage()` output using your
   repository's command-index generator (for example, `command-index-format`),
   and link `references/command-index.md` from `SKILL.md` as a read-only `grep`
   fallback.

## Shared Pre-Publish Checklist

Before publishing or committing a reusable skill (workflow or criterion), verify
that:

- [ ] Additions clear the frontier-model bar (verified without the skill when in
  doubt) rather than restating pretraining or `--help` knowledge.
- [ ] No hard mandates or cross-references to sibling skills in your personal
  collection exist (referencing shared public or organization-wide skills is
  acceptable).
- [ ] No relative Markdown links point outside the skill's own folder tree
  (`../`).
- [ ] No shell code blocks execute scripts belonging to another skill unless the
  script is in system `PATH` or explicitly checked for.
- [ ] All filesystem paths are resolved dynamically or relative to the skill's
  own root directory.
- [ ] Secondary actions describe the required *capability* first, offering
  specific tool names only as non-binding examples.
- [ ] Instructions teach general domain procedures rather than overfitting to
  benchmark tasks (no leaked grader metrics, container quirks, or fixture
  literals) and explain API asymmetries once with their *why* instead of
  repeating `NEVER`/`MUST` bans.
- [ ] Empirical performance claims in `SKILL.md` and `references/` use
  approximate, outward-rounded figures that enclose the measured range, preserve
  meaning-changing qualifiers, and explicitly label projections or mechanisms
  under study, while detailed raw benchmark tables are recorded in associated
  persistent storage when available.
- [ ] Supporting files sit one level deep from `SKILL.md` and link directly from
  it, with delegated subagent or reviewer prompts kept free of orchestration
  prose and named by role rather than step number.
- [ ] If the skill includes `references/command-index.md`, it is regenerated
  from live `--help` output and linked from `SKILL.md` as a read-only `grep`
  fallback.
