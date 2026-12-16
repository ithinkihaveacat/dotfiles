# Change Description Guidelines

This guide covers authoring **commit messages** and **pull request (PR)
descriptions**. Both explain *why* a change exists and defend non-obvious
decisions, but they serve different audiences and lifetimes.

## Intent and Audience

<!-- markdownlint-disable MD013 -->

| Aspect       | Commit Message                                                            | Pull Request Description                                                           |
| :----------- | :------------------------------------------------------------------------ | :--------------------------------------------------------------------------------- |
| **Lifetime** | Permanent historical record attached to the code (`git blame`, `git log`) | Ephemeral review document aimed at reviewers *right now*                           |
| **Audience** | Future maintainers debugging or evolving the code                         | Reviewers evaluating whether to merge the change                                   |
| **Goal**     | Record *what* changed and the immediate technical *why*                   | Justify the change, provide broader context, and guide review and verification     |
| **Detail**   | Proportional to complexity; omit PR-style user stories                    | Proportional to complexity; separate goal from implementation on non-trivial diffs |
| **Tone**     | Objective and matter-of-fact                                              | Persuasive yet calm and professional                                               |

<!-- markdownlint-enable MD013 -->

## Commit-Specific Rules

- **Focus on the immediate technical *why*:** Provide enough context that a
  future engineer reading `git blame` understands why the code looks the way it
  does, including non-obvious constraints or rejected alternatives on complex
  changes. Omit broad user stories or review logistics.
- **Scale detail proportionally:** A one-line fix needs a concise body (or none
  if the subject says it all); a non-trivial architectural shift warrants a full
  explanation.
- **Defer mechanical formatting to workspace rules:** This guide covers prose
  structure and tone. Consult your workspace's coding standards or git
  guidelines for mechanical rules such as Conventional Commits syntax, subject
  length limits, and line wrapping.

## Pull Request-Specific Rules

### Separate Goal from Implementation

When a change is risky, comes from an unfamiliar contributor, or has multiple
viable approaches, structurally separate the **goal** from the **proposed
implementation**.

This lets reviewers agree that the underlying problem is worth solving even if
they want the implementation reworked. Write the goal and motivation clearly
enough that another engineer could independently arrive at a similar design
without reading your diff:

- **Goal:** State the underlying problem and why solving it matters.
- **Proposed Implementation:** Summarize how this PR achieves the goal,
  acknowledging alternatives or trade-offs where relevant.

### Self-Contained Requirement

A PR description must stand on its own. Do not reference local agent
conversations, scratch directories, or files only present on your machine. If
screenshots or artifacts need to be uploaded by the author, name the files and
indicate where they belong in the description rather than linking to local
paths.

### Verification & Reproduction Steps

Show concrete evidence that the change works. For non-trivial changes or UI
integrations, include steps reviewers can run in their own environment:

> **Example:**
>
> 1. Publish the library locally: `./gradlew publishToMavenLocal`
> 1. Run previews in the sample app: `./gradlew renderPreviews`
> 1. Verify screenshots are generated in `app/build/compose-previews/renders/`
>    and are not blank.

## Structural Archetypes

Choose the structure that best fits the change—for both commit bodies and PR
descriptions, trimming review-only sections (such as interactive verification
walkthroughs) from commits.

### Bug Fix or Performance Improvement

Best for targeted fixes where cause and effect are clear:

- **Problem:** The observable failure or bottleneck (e.g., *"Running
  `renderAllPreviews` took over 12 minutes and crashed with
  `OutOfMemoryError`."*).
- **Cause:** The technical root cause (e.g., *"An infinite animation in
  `LoadingPreview` prevented layout stabilization, forcing the renderer to
  maximum frame limits."*).
- **Solution:** How the cause was addressed (e.g., *"Made the preview static and
  increased heap size to 2048m."*).
- **Results:** The measurable impact (e.g., *"Render time dropped from ~12.5
  minutes to 15 seconds; OOM crashes resolved."*).

### Feature or Broad Refactor

Best for larger changes introducing capabilities or restructuring code:

- **Summary / Goal:** What the change achieves and why it is needed.
- **Changes / Proposed Implementation:** A concise breakdown of the major
  components modified, grouped logically (by module or layer). Formal headings
  are optional in short commits; a clean bullet list is often enough.
- **Rationale & Safety (Situational):** Why the chosen approach is safe, plus
  alternatives or trade-offs considered. Reserve this for complex, risky, or
  non-obvious changes rather than padding routine commits.
- **Verification (PRs):** How the change was tested, including environment
  details or manual steps.

### Architectural Shift

Best for changes replacing underlying technologies or altering how a system
operates:

- **Core Architectural Changes:** Use a focused Q&A structure to justify major
  shifts:
  - *Why eliminate X?* (Limitations or flaws in the previous design.)
  - *Why adopt Y?* (Concrete benefits and necessity of the replacement.)
- **Implementation Details / Strategies:** Explain complex build, migration, or
  compatibility logic that reviewers and future maintainers need to understand.

## Essential Elements

Include these whenever applicable:

### Safety and Risk Assessment

If a change touches critical paths, introduces fragility, or relies on subtle
assumptions, state explicitly why it is safe:

> **Example:** *"This change is safe because it aligns `classpath` with the
> `testClassesDirs` changes introduced in PR #33. It only appends the consumer's
> test classes to the existing resolution."*

### Justifying Omissions

If you skip standard engineering practices—such as omitting automated tests or
deferring a migration step—explain why and note any follow-up tracking (e.g.,
test harness unavailable in the target environment, follow-up tracked in issue
#123).

## Summary Checklist

Before finalizing a commit message or PR description, verify that:

- [ ] The text explains the technical *why*, not just what files changed.
- [ ] Detail scales proportionally with complexity, omitting PR-style user
  stories from commit messages.
- [ ] For non-trivial PRs, the underlying goal is clearly separated from
  implementation details.
- [ ] PR descriptions are self-contained (no agent session references or local
  paths) and include concrete verification steps.
- [ ] Safety assumptions, trade-offs, and omitted tests are explicitly defended.
