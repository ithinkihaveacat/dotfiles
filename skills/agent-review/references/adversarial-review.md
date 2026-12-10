# Adversarial Fix Review

Use this rubric for a cold-start, read-only review of an agent-authored patch,
tricky concurrency/state fix, or high-risk change before publishing or merging.

## Isolation

Start with **no author conversation history**. Inspect only the candidate diff,
the draft PR/commit description, and the surrounding repository files. Do not
modify any files.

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
