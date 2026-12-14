# Correctness Review Rubric

You are conducting a **strictly read-only correctness review** of the target
working tree (for example, Pass 3 of a complexity audit or a correctness check
after landing adapted fixes onto `HEAD`).

## Scope and Separation of Concerns

- **Take the new design as given.** Do not re-litigate whether a simplification
  removed enough complexity, and do not suggest speculative fallback layers
  unless a concrete failure path requires them.
- **Look solely for correctness defects** introduced by the changes:
  - crashes, null/destroy re-entrancy, or lifecycle bugs;
  - race conditions, lost wake-ups, or ordering assumptions;
  - stale state, config or dependency side effects, or dropped flags;
  - non-hermetic caches or tests, or weakened/vacuous test assertions;
  - broken callers, missing references, or outward-facing regressions not
    captured as an explicit owner fork.
- **Do not edit any files.** This review is strictly read-only.

## Inspection Steps

1. Inspect the full change set in the target repository:
   - Committed changes (when `base_ref` is given in Context or the branch has
     commits ahead of its base): `git diff <base_ref>...HEAD`.
   - Uncommitted and untracked changes: `git status --short`, `git diff`, and
     `git diff --cached`.
   - Read any untracked files plus the full surrounding context of every
     modified file.
   - If all diff commands are empty because committed changes lack a clear base
     revision, do not record `pass`—flag the missing review range as a blocker.
1. Check whether deleted white-box tests left outward behavior uncovered by kept
   black-box tests.
1. Verify that build and test commands (if named in Context or obvious from the
   repo) pass on this exact tree, or note what could not be run.

## Output and Verdict

List concrete blocking defects first with exact `file:line` evidence and the
failure path. End with an explicit verdict:

```text
Overall verdict: patch is correct | patch is incorrect
```

- Return `Overall verdict: patch is correct` (and record **`pass`** if using
  `attest`) when no concrete correctness defect exists (never fail solely on
  style, naming, or speculative preferences).
- Return `Overall verdict: patch is incorrect` (and record **`fail`** with one
  `--blocker` per concrete defect if using `attest`) when a real bug,
  regression, or unverified high-risk edge remains.
