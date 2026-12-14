---
name: agent-review
description: >-
  Runs read-only code reviews (branches, diffs, commits, PRs), multi-pass
  complexity audits, and state-machine or TLA+ formal audits (via everystate),
  either in-session or through external CLI agents (Codex, Claude, agy). Use
  when reviewing changes, getting a second opinion on diffs, hunting for races
  or state bugs, or auditing a codebase for accidental complexity. Do not use
  for editing prose or reviewing design documents.
compatibility: >-
  Requires git. Optional external review agents: codex, claude, agy. Optional
  TLA+ model checker for formal audits: everystate (via npx everystate).
---

# Agent Review

This skill covers three independent, read-only review modes. Keep their concerns
separate:

- **Code review** — Checks a change (branch, diff, commit, working tree, or PR)
  for concrete defects introduced by the change, taking the design as given.
  Follow [Code Review Rubric](rubrics/code-review.md) for standard P0–P3
  reviews, [Adversarial Review Rubric](rubrics/adversarial-review.md) for
  cold-start verification of agent-authored or high-risk patches (checking full
  modified files, callers/callees, unstated decisions, and vacuous or missing
  branch tests), or [Correctness Review Rubric](rubrics/correctness-review.md)
  for correctness-only checks of simplifications and refactors.
- **Complexity audit** — Checks a working project or subsystem for
  disproportionate accidental complexity or runtime waste, tests clean fixes in
  isolated scratch copies, runs a correctness-only check, and reports the real
  payoff. Follow [Complexity Audit](references/complexity-audit.md).
- **State-machine and formal audit** — Maps implicit state machines, checks
  external boundaries, model-checks high-risk interleavings with
  `npx everystate` (TLA+) in scratch, and opens with a plain-English (Crystal
  Mark) summary of confirmed risks. Follow
  [State-Machine and Formal Audit](references/formal-audit.md).

## Choose the Execution Role

- **Reviewer or auditor session:** If you were asked to review or audit the repo
  yourself (or told this is a synthesized session), run the matching workflow
  directly. Do not launch a second copy of your own CLI just because it has
  native review support.
- **Delegating session:** If the user asked for an independent review from a
  named external CLI agent (`codex`, `claude`, `agy`), delegate as below.

## Delegating to an External Agent

### Code Reviews (`review-with-agent`)

Run the launcher from the target repository
(`<skill-dir>/scripts/review-with-agent`, where `<skill-dir>` is the directory
containing this `SKILL.md`):

```bash
<skill-dir>/scripts/review-with-agent --agent codex --base main
<skill-dir>/scripts/review-with-agent --agent claude --base main
<skill-dir>/scripts/review-with-agent --agent agy --commit HEAD
<skill-dir>/scripts/review-with-agent --agent agy --uncommitted
```

Run `<skill-dir>/scripts/review-with-agent --help` for full options (`--dry-run`
previews the command; `--synthesized` forces the portable workflow). If `--help`
is blocked, search [Command Index](references/command-index.md) with `grep`.

- **Do not use `claude ultrareview` or add `ultra`:** That invokes a
  cloud-hosted multi-agent service with different cost and execution.
- **`agy` has no forced skill syntax:** Its prompt names `agent-review`
  explicitly; check verbose logs if activation matters.
- **Subagent fallback (exit `127`):** If no supported CLI is on `$PATH`, spawn
  an isolated read-only subagent using the matching rubric directly.

### Unattended Complexity or State-Machine Audits

`review-with-agent` handles code reviews only. For an unattended complexity or
state-machine audit, launch `codex exec`, `claude -p`, or `agy --print`
non-interactively, pointing it at this skill, the matching reference guide
(`references/complexity-audit.md` or `references/formal-audit.md`), and an
external scratch directory so the target checkout stays untouched.

## Attested Cold-Review Gate (Capability-First)

When an authoring or auditing session invokes any rubric in `rubrics/` as an
independent verification gate (required for adversarial fix reviews and
complexity-audit Pass 3; optional for standard code reviews), check whether
`attest` is on `PATH` (`command -v attest`):

- **When `attest` is available (required):**
  1. Snapshot the target repository and issue a challenge against the chosen
     rubric (`<name>` = `code-review`, `adversarial-review`, or
     `correctness-review`):
     `attest challenge --predicate <name> --rubric <skill-dir>/rubrics/<name>.md --repo <repo>`
     (pass `--var base_ref=<ref>` whenever the changes under review include
     commits, plus any other relevant context such as test commands).
  1. Launch a fresh, read-only subagent with **only** the nonce and this
     instruction:
     `Run 'attest fetch --nonce <nonce>' and follow its instructions.` Do not
     paraphrase or trim the rubric.
  1. On `fail`—or if the review expires, crashes, or goes stale before
     completion—fix confirmed blockers surgically, re-run relevant checks, and
     repeat from step 1 (up to 3 attempts total). If a blocker or incomplete
     review remains unresolved after bounded retries, stop and escalate
     honestly.
  1. Verify the exact challenge against the final tree with
     `attest require --nonce <nonce> --repo <repo>` (if it fails, inspect
     `attest status --nonce <nonce> --repo <repo>`), and stamp the report or
     handoff with `attested: pass (<worktree-sha256:...>)`,
     `attested: fail (escalated after N attempts)`, or
     `attestation incomplete (<missing|pending|expired|stale|error>)`.
- **Fallback only when `attest` is unavailable on `PATH`:** Launch a fresh,
  read-only subagent directly against `<skill-dir>/rubrics/<name>.md` without
  modifying files and label the handoff `unattested (attest unavailable)`.

If you were invoked directly as the reviewer (not authoring a gate), follow the
matching rubric directly without spawning another reviewer.

## Handling Review Results

Treat every finding as unverified until checked against the code, and never
modify the target checkout or open a PR unless the user explicitly asks:

- **Code reviews:** For substantive reviews, track whether each finding was
  accepted, rejected with evidence, or partly adopted, and run a fresh review
  after non-trivial fixes rather than resuming the old reviewer session.
- **Complexity audits:** When asked to land proven fixes, apply no-decision
  fixes in revertible steps (hold owner forks until settled), run
  [Correctness Review Rubric](rubrics/correctness-review.md) if anything adapted
  to `HEAD`, and close with a plain-English summary of benefits and the diff
  breakdown.
- **State-machine audits:** Keep temporary TLA+ specs in scratch unless asked to
  commit them. Pair landed bug fixes with a regression test (and re-run
  `everystate` if a TLA+ spec is committed).

## Reference Material

Load only the workflow or rubric for your task:

### Review Rubrics (Read-Only Criteria)

Files under `rubrics/` contain pure reviewer criteria (no orchestration prose)
and can be followed directly or passed to `attest --rubric`:

- [Code Review Rubric](rubrics/code-review.md) — Standard finding threshold,
  P0–P3 priorities, and verdict format for code reviews.
- [Adversarial Review Rubric](rubrics/adversarial-review.md) — Cold-start
  criteria for agent-authored or high-risk patches (full-file reads, unstated
  behavioral changes, caller-only workarounds, and vacuous-test checks).
- [Correctness Review Rubric](rubrics/correctness-review.md) — Correctness-only
  criteria for simplifications and refactors (used by complexity-audit Pass 3
  and when landing adapted fixes onto `HEAD`).

### Multi-Pass Workflows and Tool Reference

- [Complexity Audit](references/complexity-audit.md) — Four-pass complexity
  scan, isolated fix trials, correctness pass, and reporting.
- [State-Machine and Formal Audit](references/formal-audit.md) — Implicit
  state-machine inventory, external boundaries, `everystate` TLA+ model
  checking, and plain-English reporting.
- [Command Index](references/command-index.md) — Auto-generated `--help` for
  `review-with-agent` (search with `grep` if `--help` is blocked).
