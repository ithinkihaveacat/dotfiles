# Adversarial Fix Review

Use this rubric for a cold-start, read-only review of an agent-authored patch,
tricky concurrency/state fix, or high-risk change before publishing or merging.

## Isolation and Attestation

Start with **no author conversation history**. Inspect only the candidate diff,
the draft PR/commit description, and the surrounding repository files. Do not
modify any files.

When an authoring session invokes this review as a gate (Capability-First),
check whether `attest` is on `PATH` (`command -v attest`):

- **When `attest` is available (required):**
  1. Snapshot the target repository and issue a challenge:
     `attest challenge --predicate adversarial-review --rubric <skill-dir>/references/adversarial-review.md --repo <repo>`
     (add `--var base_ref=<ref>` or `--var description=<summary>` as needed).
  1. Launch a fresh, read-only subagent with **only** the nonce and this
     instruction:
     `Run 'attest fetch --nonce <nonce>' and follow its instructions.` Do not
     paraphrase or trim this rubric.
  1. On `fail` (or an incomplete/expired/stale review), fix confirmed blockers
     and repeat from step 1 (up to 3 attempts total). If a blocker or incomplete
     review remains unresolved after bounded retries, stop and escalate
     honestly.
  1. Verify the exact challenge against the final tree with
     `attest require --nonce <nonce> --repo <repo>` and stamp the handoff with
     `attested: pass (<worktree-sha256:...>)`, `attested: fail (escalated)`, or
     `attestation incomplete (<status>)`.
- **Fallback only when `attest` is unavailable on `PATH`:** Launch a fresh,
  read-only subagent directly against this rubric and label the handoff
  `unattested (attest unavailable)`.

## What to Check

Treat the description, comments, and spec prose as **claims to verify against
executable code**:

1. **Read beyond the diff:** Read every modified file in full—including
   **untouched assertions in modified test files** that may have turned
   vacuous—plus direct callers, callees, sibling handlers, and any test doubles,
   stubs, or external contracts.
1. **Verify behavior and scope:** Trace error, retry, cancellation, and teardown
   paths to their end state. Flag:
   - Confirmed bugs or broken edge cases.
   - **Unstated behavioral changes** not justified in the draft description.
   - **Caller-only workarounds** that leave a callee or sibling caller broken.
   - **Prose/code contradictions** (comments or spec notes that disagree with
     the executable behavior).
1. **Audit test reality:** Flag tests that miss a changed branch, mock away the
   boundary under test, or vacuously pass both the right and wrong behavior.

## Output and Verdict

List concrete blocking findings first with exact `file:line` evidence and the
failure or trigger path. Place minor test-strengthening suggestions in a
separate **Non-blocking** section and ignore style, formatting, or naming nits
and already-justified trade-offs.

End with an explicit verdict:

```text
Overall verdict: patch is correct | patch is incorrect
```

Return `Overall verdict: patch is correct` when no concrete blocking defect
exists (never block solely on non-blocking test suggestions or style nits).
