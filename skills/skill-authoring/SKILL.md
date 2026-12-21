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

This skill covers authoring, refactoring, and reviewing Agent Skills
(`SKILL.md`, `references/`, and `scripts/`). It clarifies and expands on
[agentskills.io](https://agentskills.io/); you do not need to read that site to
follow this guide, though on any unintentional discrepancy prefer
`agentskills.io` unless a practical amendment is noted below.

## Skill Taxonomy

Load the reference guide matching the skill you are working on:

<!-- markdownlint-disable MD013 -->

| Skill Type                                             | Purpose                                                                          | Naming                                                                                                        | Shared rules below apply?                    |
| :----------------------------------------------------- | :------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------ | :------------------------------------------- |
| **[Workflow Skills](references/workflow-skills.md)**   | Teach how to perform a class of task or operate a tool (procedures and scripts). | Tool/domain noun (`git-vcs`, `sql-queries`); verb-first imperative (`make-*`, `extract-*`) for manual actions | Yes (full shared rules)                      |
| **[Criterion Skills](references/criterion-skills.md)** | Define a verifiable quality bar, how to check it, and how to build toward it.    | Outcome or surface noun phrase (`wear-sensor-efficiency`), never an SDLC phase                                | Yes (full shared rules)                      |
| **[Knowledge Skills](references/knowledge-skills.md)** | Record current facts about particular systems, accounts, people, and places.     | System, place, or entity noun (`homelab`, `prod-cluster`)                                                     | Bundled scripts only (personal/non-portable) |

<!-- markdownlint-enable MD013 -->

## Shared Rules for Reusable Skills

These rules apply to all **workflow** and **criterion** skills, and to any
scripts bundled in **knowledge** skills.

### What Belongs in a Reusable Skill

Target frontier models (and their near-equivalent distilled variants). Keep only
what they cannot readily discover from pretraining, public docs, or `--help`:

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

- **Test your intuition:** Check an unprimed baseline prompt (no skill or
  leading keywords) on a realistic symptom or fixture—scaling to paired evals on
  larger skills. If the baseline handles it cleanly, leave it out.
- **Calibrate degrees of freedom:** Reserve exact commands for fragile or
  destructive steps; use decision rules and rationale where multiple approaches
  work.

### Portability & Capability-First Authoring

Design reusable skills to install standalone without requiring sibling skills
from your personal collection (exemptions: referencing widely shared public or
org-wide skills, or strictly personal workstation-only skills):

- **No cross-skill coupling or hardcoded paths:** Do not mandate personal
  sibling skills, link outside the skill tree (`../other-skill/`), assume
  another skill's `scripts/` is on `PATH` or CWD, or hardcode overlay paths
  (`~/.dotfiles/...`, `~/.corp/...`, `~/.private/...`). Resolve skill assets
  relative to `SKILL.md` or the script itself.
- **Capability first, exemplar second:** State each requirement using standard
  CLI primitives (`adb`, `git`, `curl`, `python3`, `bash`), then mention
  specialized helpers only as optional, non-binding examples if present in the
  workspace.

### Generalizing from Tasks & Evaluations (Anti-Overfitting)

Teach how to handle a *class of problems* across any repository, not how to pass
one task or benchmark:

- **Strip task and grader artifacts:** Omit *"before completing the task"*
  cleanup steps, grader heuristics (`stddev > 0`), sandbox quirks
  (`Container $HOME is read-only`), and fixture literals (hardcoded colors,
  initials, bespoke asset scripts).
- **Keep project quirks conditional & rules package-level:** Frame unusual
  configs (`android.builtInKotlin=false`, `src/debug/` moves) conditionally
  (`If a project configures X...`) or under Troubleshooting; avoid cherry-picked
  "Essential" symbol lists from benchmark fixtures.
- **Explain asymmetries once; fix flawed evals:** When models mis-import or
  misuse an API, explain the design once with its *why* instead of scattering
  all-caps `NEVER`/`MUST` bans. If removing an overfitted hint hurts a
  benchmark, clarify the general concept or fix the eval.

### Empirical Claims & External Evidence

Separate actionable engineering facts (in `SKILL.md` and `references/`) from raw
experimental data (in external project/git storage):

- **State decision rules directly:** Lead with mechanisms and guidelines rather
  than experiment narratives, adding brief grounding where helpful (*"in
  repeated benchmark runs"*, *"observed in kernel suspend traces"*).
- **Round figures outward and keep key qualifiers:** Avoid hyper-specific ranges
  (`142.38 ms to 31.14–38.92 ms`). Round outward so the stated range still
  encloses what was measured (`62–71%` → `"roughly 60–75%"`, never narrow or
  shift it), add a sub-metric only when needed to prevent misreading the
  headline, and preserve meaning-changing qualifiers (sample size, non-prod
  conditions, unmeasured gaps).
- **Label projections and log deep sourcing externally:** Explicitly label model
  estimates or mechanisms under study (*"projected"*, *"under investigation"*).
  For substantial benchmarks or audits, record raw tables and methodology in an
  associated project tracker or git history when available (skip for lightweight
  notes; never link private tracker paths inside a reusable skill).

### Supporting Files & Subagent Prompts

- **Keep references one level deep:** Link every reference, asset, or prompt
  directly from `SKILL.md` with a note on when to load it. Avoid nested
  `references/<subdir>/` hierarchies and thin wrapper chains.
- **Keep delegated prompts pure and role-named:** Put subagent or reviewer
  criteria in standalone files (e.g., `rubrics/correctness-review.md` rather
  than `pass3.md`) free of orchestration prose or redundant placeholders; keep
  the delegation protocol once in `SKILL.md`.

### Bundled Scripts & Generated Command Indexes

When a skill bundles executables in `scripts/`:

1. **Document both `$PATH` and `<skill-dir>` invocation (practical amendment to
   `agentskills.io`):** Because harnesses typically run from the workspace root
   rather than the skill directory, do not rely on bare `./scripts/<tool>`. Show
   both `$PATH` usage (`taskgo <cmd>`) and `<skill-dir>/scripts/<tool> <cmd>`.

1. **Keep `SKILL.md` lean:** Give a one-line invocation shape and non-obvious
   gotchas per tool; point to `<tool> --help` instead of copying flag tables.

1. **Use `references/command-index.md` selectively:** Add one only for
   multi-tool skills or permission-gated harnesses where `--help` cannot run,
   linked from `SKILL.md` as a read-only `grep` fallback. Embed marker blocks
   and refresh them with your repo's generator (e.g., `command-index-format`)
   rather than editing by hand:

   ```markdown
   <!-- generated: ../scripts/<script-name> --help -->
   (generated block)
   <!-- /generated -->
   ```

## Shared Pre-Publish Checklist

Before committing a reusable skill (workflow or criterion), verify that:

- [ ] Additions clear the frontier-model bar (verified without the skill when in
  doubt) and teach general domain rules rather than benchmark-overfitted hints.
- [ ] No sibling-skill dependencies, `../` cross-skill links, hardcoded overlay
  paths, or unguarded external script calls remain; secondary actions are
  capability-first with optional exemplars.
- [ ] Empirical figures are outward-rounded with meaning-changing qualifiers,
  projections are labeled, and substantial raw data is logged externally when
  available.
- [ ] Supporting files sit one level deep from `SKILL.md`, with delegated
  prompts pure and named by role.
- [ ] Bundled scripts document both `$PATH` and `<skill-dir>/scripts/`, and any
  `references/command-index.md` is freshly generated and linked as a `grep`
  fallback.
