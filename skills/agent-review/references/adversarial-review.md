# Adversarial Fix Review

Use this workflow for a cold-start, read-only review of an agent-authored patch,
tricky concurrency/state fix, or high-risk change before publishing or merging.

The reviewer criteria live in the standalone
[Adversarial Review Rubric](rubrics/adversarial-review.md) so the reviewer never
receives orchestration instructions.

## Running as a Gate (Capability-First)

When an authoring session invokes this review, check whether `attest` is on
`PATH` (`command -v attest`):

- **When `attest` is available (required):**
  1. Snapshot the target repository and issue a challenge against the standalone
     rubric:
     `attest challenge --predicate adversarial-review --rubric <skill-dir>/references/rubrics/adversarial-review.md --repo <repo>`
     (add `--var base_ref=<ref>` or `--var description=<summary>` as needed).
  1. Launch a fresh, read-only subagent with **only** the nonce and this
     instruction:
     `Run 'attest fetch --nonce <nonce>' and follow its instructions.` Do not
     paraphrase or trim the rubric.
  1. On `fail` (or an expired, stale, or crashed review), fix confirmed blockers
     and repeat from step 1 (up to 3 attempts total). If a blocker or incomplete
     review remains unresolved after bounded retries, stop and escalate
     honestly.
  1. Verify the exact challenge against the final tree with
     `attest require --nonce <nonce> --repo <repo>` and stamp the handoff with
     `attested: pass (<worktree-sha256:...>)`, `attested: fail (escalated)`, or
     `attestation incomplete (<status>)`.
- **Fallback only when `attest` is unavailable on `PATH`:** Launch a fresh,
  read-only subagent directly against
  [Adversarial Review Rubric](rubrics/adversarial-review.md) and label the
  handoff `unattested (attest unavailable)`.

## Running Directly as the Reviewer

If you were invoked directly as the cold reviewer (not through `attest fetch`),
follow [Adversarial Review Rubric](rubrics/adversarial-review.md) directly
without spawning another reviewer.
