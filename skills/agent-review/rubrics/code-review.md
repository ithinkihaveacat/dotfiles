# Code Review Rubric

## Finding Threshold

Report an issue only when all of these hold:

1. The change introduced it (do not report pre-existing defects).
1. It has a concrete impact on correctness, security, performance, reliability,
   or maintainability.
1. It is discrete, actionable, and backed by a specific input, environment, or
   execution path from the repo (not speculation about hypothetical callers).
1. It is not an intentional behavior change described by the request or repo
   rules.
1. The author would probably fix it after seeing the evidence.

Do not report style, formatting, naming, or doc nits unless they cause a real
bug or maintenance hazard; broad refactoring preferences; missing tests without
an accompanying behavior risk; or findings outside the diff.

Do not stop after the first defect. Report every independent issue that clears
the threshold, and deduplicate overlapping findings.

## Repository Rules

Apply the root and scoped instruction files governing each changed file
(more-specific rules win). Cite the relevant line range only when a repo rule
supplies a specific invariant or requirement beyond general correctness advice.

## Priorities

- **P0:** Release blocker or severe data/security impact needing immediate fix.
- **P1:** Urgent defect to fix in the next cycle.
- **P2:** Normal actionable defect.
- **P3:** Low-impact defect still clearly worth fixing.

## Output

List findings first, ordered by priority, with a `[P0]`–`[P3]` tag, file and
line location, and a concise explanation of the failure and trigger condition
(include a short code sketch if it makes the fix clearer). Skip praise and
filler. End with an overall verdict:

```text
1. [P1] <concise title>
   <path>:<line>
   <concise explanation>

Overall verdict: patch is correct | patch is incorrect
Explanation: <one to three sentences>
```

If nothing qualifies, return `No findings.` followed by
`Overall verdict: patch is correct` and a brief explanation. Ignore non-blocking
nits when choosing the verdict.
