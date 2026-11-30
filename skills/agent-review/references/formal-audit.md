# State-Machine and Formal Audit

## Overview

Find state-machine defects across a working project or subsystem: invalid
states, races, lost updates, stuck states, and silent state divergence.

Top-down formal verification misses bugs when it inspects only one obvious
module or checks only a single headline promise. Separate broad discovery from
targeted model checking so the codebase tells you what to verify:

1. **Discover implicit state machines** across the target codebase or subsystem
   before narrowing scope.
1. **Map states, transitions, and failure modes** to surface candidate defects
   and decide which ones depend on event ordering.
1. **Check external boundaries** for opaque OS, SDK, or service state that the
   repo does not expose—and ask the user when it may be obtainable.
1. **Model-check high-risk interleavings** with
   [`everystate`](https://github.com/mattzcarey/everystate) (TLA+) in an
   external scratch directory.
1. **Summarize in plain English** with verified evidence and honest bounds.

## 1. Discover implicit state machines

Read the target codebase broadly before picking anything to model. Real state
machines are rarely named as such—look wherever lifecycles live (flags, queues,
caches, connections, async flows, UI or platform lifecycles, background jobs,
data status columns) and do not stop at the first obvious one.

## 2. Map states, transitions, and failure modes

For each machine, map its states, transitions, and any derived views or getters
(computed status flags, snapshots, UI indicators). Derived views are easy to
overlook and frequently contradict internal state.

Flag any invalid states, races, lost updates, liveness hazards, or error paths
that leave state split, citing exact files and lines. Use your judgment on what
matters for the target domain, and separate **event-ordering defects** (worth
model-checking) from **direct code defects** (such as a missing timeout or
swallowed error, which are better reported directly with code evidence than
forced into a TLA+ model).

## 2b. Check external boundaries and missing platform state

Before model-checking, list the external state machines the code interacts with
(OS process, service, or power lifecycles; platform SDKs or system daemons;
databases; message brokers; hardware or permission states) and note which
transitions or preconditions cannot be verified from this repository alone.

- **Interactive sessions:** If a high-risk external boundary is opaque—meaning
  an unmodeled OS, SDK, or service rule could cause a crash, leak, or race that
  the app code alone will not reveal—pause briefly before Step 3. Name the
  specific boundary and ask the user whether they want to:
  1. Point to an existing platform contract (`.yaml`/`.tla`), runtime trace, or
     upstream source checkout to include in Step 3;
  1. Have you draft a reusable YAML platform-contract request for the platform
     owner (without requiring TLA+ tooling on the provider's side); or
  1. Proceed now with explicit idealized assumptions.
- **Unattended sessions:** Proceed with explicit assumptions and list the
  unmodeled external boundaries prominently in Coverage and Omissions.
- **Keep the bar high:** Do not pause for standard library behavior or contracts
  already visible in local code or docs—only for genuinely opaque, high-risk
  platform boundaries.

## 3. Model-check high-risk interleavings with everystate

For machines where correctness depends on async or concurrent interleavings,
write small, bounded `.tla` and `.cfg` files in an external scratch directory
(leaving the target checkout untouched) and run
[`everystate`](https://github.com/mattzcarey/everystate) (standalone TLA+ model
checker, no Java required):

```bash
npx everystate -workers auto Spec.tla
npx everystate -workers auto -config Alt.cfg Spec.tla
# Optional: check recorded execution traces against the model
npx everystate conform -trace run.jsonl Spec.tla
```

Key exit codes: `0` (all reachable states passed), `11` (deadlock), `12`
(invariant violated), `13` (liveness violated), `150`/`151` (parse error).

Keep these practices tight—this is where formal checks silently mislead if
skipped:

- **Import platform environment contracts when available.** If the user provides
  (or the workspace contains) reusable OS or SDK contract files (`.yaml` or
  `.tla` environment modules), compile or wire the app's API calls onto them
  instead of inventing idealized OS stubs. When recorded runtime traces are
  available, validate the environment model with
  `npx everystate conform -trace`.
- **Model derived views and failure paths.** Encode derived getters/snapshots as
  TLA+ operators alongside the core promises and candidate invariants from Step
  2, and prefer exact accounting (`=`) over loose inequalities (`<=`) unless
  asymmetry is intentional.
- **Keep bounds small** (e.g., 2–3 callers or items) so exhaustive checking
  finishes quickly.
- **Verify every counterexample against the code.** Reject model-only artifacts
  where the code cannot take that step.
- **See it fail.** For passing invariants, run a mutation check (break a guard
  or reorder a step in a second `.cfg`) to confirm the checker catches it.
- **Fallback if `everystate` is unavailable:** Complete the audit with code-path
  proofs and state clearly in Coverage and Omissions that model checking was
  skipped.

## 4. Summarize in plain English and report scope

- **Executive Summary (Plain English — Crystal Mark principles):** Open with
  short sentences, active voice, and everyday words, grouped by risk. Explain
  what actually goes wrong for users or operators—without formal-methods
  jargon—while keeping exact code identifiers and file links.
- **Findings:** Present each machine's state/transition map, confirmed defects
  with file/line citations, and shortest `everystate` counterexamples retold in
  the code's own words.
- **Coverage and Omissions:** State which machines were model-checked (with
  bounds, verified/violated invariants, and mutation checks), which were audited
  by code review only, and what the models left out.

## Ground rules

- **Read-only on the target checkout.** Do not edit target files, commit TLA+
  specs, or open pull requests unless explicitly asked.
- **Evidence over speculation.** Back every finding with a code-verified
  `everystate` counterexample or a concrete, line-cited code path.
- **Honest bounds.** A pass covers only the checked invariants on the modeled
  abstraction at the chosen bounds, never the whole system.
