# State-Machine and Formal Audit

## Contents

- [Overview](#overview)
- [Pass 1: Inventory implicit state machines](#pass-1-inventory-implicit-state-machines)
- [Pass 2: Map states, transitions, and failure modes](#pass-2-map-states-transitions-and-failure-modes)
- [Pass 3: Model-check high-risk interleavings with everystate](#pass-3-model-check-high-risk-interleavings-with-everystate)
- [Pass 4: Summarize in plain English and report scope](#pass-4-summarize-in-plain-english-and-report-scope)
- [Ground rules](#ground-rules)

## Overview

This audit finds state-machine defects across a working project or subsystem:
invalid states, concurrency races, lost updates, stuck states, and silent state
divergence.

Top-down formal verification misses bugs when it inspects only one obvious
module or checks only a single headline invariant. Work in four passes so broad
discovery feeds exhaustive model checking:

1. **Pass 1 — Inventory implicit state machines.** Scan the target codebase or
   subsystem for every stateful lifecycle; do not stop at the first obvious
   queue or lock.
1. **Pass 2 — Map states, transitions, and failure modes.** Map each machine's
   states, transitions, and derived views, and flag candidate defects.
1. **Pass 3 — Model-check high-risk interleavings.** Translate the machines
   whose correctness depends on event ordering or concurrency into small,
   bounded TLA+ specs and check them with
   [`everystate`](https://github.com/mattzcarey/everystate).
1. **Pass 4 — Summarize in plain English.** Open with a plain-English summary of
   confirmed risks, followed by verified traces, code citations, and an honest
   scope and omissions note.

## Pass 1: Inventory implicit state machines

Read the target codebase before narrowing scope. Most state machines in real
code are implicit—spread across boolean or nullable flags, enums, timers,
queues, caches, database status columns, and UI or platform lifecycles.

Look across domains appropriate to the target, such as:

- **Servers and workers:** single-flight locks, job queues, connection or
  transaction lifecycles, retry/backoff loops, pagination cursors, cache
  invalidation, graceful shutdown.
- **UI and client code:** async fetch/abort/sequence guards, optimistic updates,
  polling loops, form or modal lifecycles, client-side caches, reconnect flows.
- **Mobile and embedded apps:** screen/activity/view-model lifecycles,
  background work, peripheral/BLE/network connection states, offline sync.
- **Data layers:** status transitions, soft-delete/reappearance flows,
  materialized views, multi-step writes that can partially fail.

For each machine, record its source files, its state variables, its entry
points, and any public getters or snapshots derived from its state.

## Pass 2: Map states, transitions, and failure modes

For each machine from Pass 1, map its states, allowed transitions, and derived
views (computed booleans, status payloads, UI indicators). Then check for:

- **Invalid or contradictory states:** combinations of flags or derived getters
  that disagree with the underlying phase or lifecycle state.
- **Concurrency and ordering races:** overlapping calls, cancel-before-start
  windows, teardown racing with new work, out-of-order async responses.
- **Lost updates and clobbering:** silent drops, stale overwrites, cleanup
  clearing or failing to clear state at the wrong boundary.
- **Liveness and error-handling gaps:** missing timeouts, unbounded loops,
  swallowed errors that leave two state stores out of sync.

Keep Pass 2 evidence-backed: cite exact files and lines for every candidate
defect, and distinguish **interleaving defects** (event-order dependent) from
**direct code defects** (e.g., a missing timeout or swallowed exception).

## Pass 3: Model-check high-risk interleavings with everystate

Use [`everystate`](https://github.com/mattzcarey/everystate) (a standalone TLA+
model checker, no Java required) on the machines where correctness depends on
async or concurrent interleavings. Keep direct, non-interleaving defects as
code-evidenced findings rather than forcing artificial TLA+ models.

Write temporary `.tla` and `.cfg` files in an external scratch directory so the
target checkout stays untouched unless the user asks to commit specs.

1. **Model the interleaving steps faithfully.** Give each piece of state that
   matters one variable, and each indivisible step one action. Include derived
   getters or snapshots as TLA+ operators so contradictions against internal
   state are checkable. Include failure and cancellation paths.
1. **Keep the model small and finite.** Bound constants in `.cfg` (e.g., 2–3
   items or callers, 2–3 retries) so exhaustive checking finishes quickly.
1. **Encode both core promises and Pass 2 invariants.** Start with `TypeOK`,
   then add safety invariants (`INVARIANT`) and liveness properties (`PROPERTY`
   with fairness) covering both the machine's main promises and the failure
   modes surfaced in Pass 2. Prefer exact accounting over loose inequalities
   unless asymmetry is intentional.
1. **Run `everystate`:**

```bash
npx everystate -workers auto Spec.tla
npx everystate -workers auto -config Alt.cfg Spec.tla
# Optional: check recorded execution traces against the model
npx everystate conform -trace run.jsonl Spec.tla
```

Key exit codes: `0` (all reachable states passed), `11` (deadlock), `12`
(invariant violated), `13` (liveness violated), `150`/`151` (spec or `.cfg`
parse error).

1. **Verify every result against the code:**
   - On a violation, trace the shortest counterexample back to the real code.
     Reject model-only artifacts where the code cannot actually take that step.
   - On a pass, run at least one mutation check (break a guard or reorder a step
     in a second `.cfg`) to confirm the invariant actually fails when the bug is
     present.
1. **Fallback when `everystate` is unavailable:** If `everystate` cannot run
   (for example, offline without a cached binary), complete Passes 1, 2, and 4
   using code-path proofs and state clearly in Coverage & Omissions that Pass 3
   model checking was skipped.

## Pass 4: Summarize in plain English and report scope

Structure the final report so both technical and non-technical readers can scan
the impact immediately and engineers can act on exact evidence:

1. **Executive Summary (Plain English — Crystal Mark principles):**
   - Use short sentences, active voice, and everyday words.
   - Group findings by risk (High / Medium / Low).
   - Lead with what actually goes wrong for users or operators, while keeping
     exact code identifiers and file links.
   - Avoid formal-methods jargon in the summary; translate traces into concrete
     scenarios.
1. **State Machine Findings:** For each machine, provide a concise state and
   transition map, confirmed defects with exact file/line citations, and (where
   model-checked) the shortest `everystate` counterexample retold in the code's
   own words.
1. **Coverage and Omissions:** State clearly which machines were formally
   model-checked (with bounds, verified invariants, violated invariants, and
   mutation checks), which were audited by code review only, and what the models
   intentionally left out (such as I/O, wall-clock time, or abrupt process
   termination).

## Ground rules

- **Read-only on the target checkout.** Do not edit target files, commit TLA+
  specs, or open pull requests unless the user explicitly asks.
- **Evidence over speculation.** Every reported defect must be backed by either
  a code-verified `everystate` counterexample or a concrete, line-cited code
  path. Drop speculative findings.
- **Honest bounds.** A model-checker pass proves only the checked invariants on
  the modeled abstraction at the chosen bounds—never the absence of unmodeled
  bugs.
