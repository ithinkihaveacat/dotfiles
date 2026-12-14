# Complexity Audit — Pass 3 Correctness Review

You are running **Pass 3 (correctness-only review)** of a complexity audit on
the isolated scratch copy at `{{repo}}`.

## Scope and Separation of Concerns

- **Take the new design as given.** Do not re-litigate whether the
  simplification removed enough complexity, and do not suggest speculative
  fallback layers unless a concrete failure path requires them.
- **Look solely for correctness defects** introduced by the changes:
  - crashes, null/destroy re-entrancy, or lifecycle bugs;
  - race conditions, lost wake-ups, or ordering assumptions;
  - stale state, config or dependency side effects, or dropped flags;
  - non-hermetic caches or tests, or weakened/vacuous test assertions;
  - broken callers, missing references, or outward-facing regressions not
    captured as an explicit owner fork.
- **Do not edit any files.** This review is strictly read-only.

## Inspection Steps

1. Inspect the full diff in `{{repo}}` (`git -C "{{repo}}" status --short`,
   `git -C "{{repo}}" diff`, `git -C "{{repo}}" diff --cached`) and read any
   untracked files plus the full surrounding context of every modified file.
1. Check whether deleted white-box tests left outward behavior uncovered by kept
   black-box tests.
1. Verify that build and test commands (if named in Context or obvious from the
   repo) pass on this exact tree, or note what could not be run.

## Verdict Criteria

- Record **`pass`** when no concrete correctness defect exists (never fail
  solely on style, naming, or speculative preferences).
- Record **`fail`** with one `--blocker` per concrete defect (include exact
  `file:line` and failure path) when a real bug, regression, or unverified
  high-risk edge remains.
