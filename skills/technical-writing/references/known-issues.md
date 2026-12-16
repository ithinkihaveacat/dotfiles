# Known Issue Guidelines

This guide explains how to translate a **[Bug Report](bug-reports.md)** (a
request for a fix) into a **Known Issue** (documentation of a limitation).

## Intent and Audience

A **Known Issue** helps developers successfully navigate and work around
existing platform limitations or "working as intended" design choices.

<!-- markdownlint-disable MD013 -->

| Aspect          | Bug Report (Source)                | Known Issue (Target)                               |
| --------------- | ---------------------------------- | -------------------------------------------------- |
| **Intent**      | Request a fix from maintainers     | Help users and developers use the system as-is     |
| **Audience**    | Library, platform, or tool authors | Users and developers working with the tool or API  |
| **Action by**   | Maintainers must fix               | Users or developers must work around               |
| **Perspective** | "This is broken"                   | "This is how it works" (or "This is a limitation") |
| **Tone**        | Objective, identifying a defect    | Helpful, facilitating success                      |

<!-- markdownlint-enable MD013 -->

## Core Principles

1. **Lead with the Solution:** While bug reports lead with the defect, known
   issues lead with the workaround to immediately unblock the reader.
1. **Acceptance Over Eradication:** Treat the limitation as a reality to be
   navigated rather than a defect to be debated.
1. **Action-Oriented Framing:** Provide explicit replacement APIs or patterns
   ("Use X instead of Y") rather than open-ended problem descriptions.

## The Conversion Lifecycle

A **Known Issue** is often the final stage in the lifecycle of a **Bug Report**.

1. **Bug Report Submitted:** A user reports a defect.
1. **Triage Decision:** Maintainers decide the code will not change (e.g.,
   "WontFix", "Infeasible").
1. **Conversion:** The bug report is rewritten as a Known Issue to document the
   behavior for future users.

Writing a Known Issue implies, "We accept this behavior/limitation for now."

## Language Differences

**Bug report language:**

- "This is a bug"
- "Should behave like..."
- "Inconsistent with..."
- "Incorrect behavior"
- "Fix needed"

**Known issue language:**

- "This differs from..."
- "Use X instead of Y"
- "Currently, X is not supported by design..."
- "Due to platform limitations..."
- "Solution:" / "Workaround:"

## Structure Differences

**Bug report structure:**

1. **The Defect & Impact:** What is wrong and who or what it affects.
1. **Expected vs. Actual Behavior:** How it should behave versus what happens.
1. **Evidence / Relevant Code:** Logs, repro steps, or code pointers to orient
   maintainers.
1. **Analysis or Desired Outcome (Optional):** Root-cause hypotheses or the
   desired contract behavior.

**Known issue structure:**

1. **The Symptom:** What the user might encounter.
1. **The Workaround:** Immediate steps to unblock the user.
1. **Context:** Brief explanation of _why_ (deep technical causality is omitted
   unless it helps identify the symptom).

_Note: Known issues lead with the solution; bug reports lead with the problem._

## Translation Examples

### Example 1: API Consistency (`CompactBox`)

**DON'T (Bug Report Framing):**

> **Title:** `CompactBox` incorrectly uses Arrangement instead of Alignment
> **Defect:** `CompactBox` uses `verticalArrangement` for positioning. This is
> inconsistent with `CompactRow`, which uses `Alignment`. **Expected:** It
> should use `Alignment` to match standard semantics. **Desired outcome:** Align
> the parameter type in `CompactBox.kt`.

**DO (Known Issue Framing):**

> **Title:** `CompactBox` Vertical Axis Requires `Arrangement`. **Symptom:** You
> cannot use `Alignment` constants when configuring a `CompactBox`.
> **Workaround:** Use `Arrangement` constants (`Top`, `Center`, `Bottom`)
> instead. **Context:** This differs from `CompactRow`, which uses standard
> `Alignment` types.

### Example 2: Functional Limitation (Video Uploads)

**DON'T (Bug Report Framing):**

> **Title:** App crashes with `OutOfMemoryError` on 4k Video Uploads **Defect:**
> The upload buffer attempts to load the entire file into RAM before sending.
> **Expected:** The client should stream the file in chunks to avoid memory
> spikes. **Fix:** Implement `InputStream` handling in the network layer.

**DO (Known Issue Framing):**

> **Title:** Video Upload Size Limits **Symptom:** Uploading videos larger than
> 500MB may cause the application to terminate unexpectedly. **Workaround:**
> Compress videos before upload, or use the dedicated `ChunkedUpload` helper
> class for large files. **Context:** The standard upload helper is optimized
> for small assets (images/documents).

## When to Use Each

**Write a bug report when:**

- You want the library to change.
- You are communicating with maintainers.
- The behavior prevents a valid use case.
- You believe the behavior is unintentional.

**Write a known issue when:**

- You are documenting how to use an API.
- You are helping other developers succeed right now.
- The library behavior is unlikely to change soon (or is a design trade-off).
- You want to reduce confusion for your team.

## Summary Checklist

Before finalizing a Known Issue entry, verify that:

- [ ] The entry leads with the observable symptom and immediately presents the
  workaround.
- [ ] Language is neutral and helpful, avoiding bug-oriented phrasing ("broken",
  "incorrect", "needs fix").
- [ ] Context is concise and explains why the behavior occurs without deep
  internal speculation.
- [ ] Replacement APIs or workaround code snippets are tested and
  copy-pasteable.
