# Bug Report Guidelines

This document outlines the standard operating procedure for documenting bugs.

## Intent and Audience

A bug report captures actionable information that allows engineers to understand
a defect's impact, verify what is happening, and decide how to fix it.

- **Goal:** Request a fix or investigation from library/tool maintainers with
  clear, factual evidence tailored to the audience and relationship. (When a
  behavior is confirmed "working as intended" or unlikely to change, convert it
  using [Known Issues](known-issues.md).)
- **Audience:** Library, platform, and tool maintainers.
- **Tone:** Objective, factual, and collegial. Omit speculation from factual
  observations (reserve hypotheses for an optional Analysis section).

## Choosing a Reporting Posture

The full forensic structure below is the **default** for most bugs, especially
crashes, rendering glitches, intermittent device issues, and unfamiliar triage
queues. When you have an ongoing working relationship with the owning team and
clearly defined roles (for example, DevRel or PM reporting to library
maintainers, or library engineers requesting updates to docs and sample code),
or when an issue is a narrow low-priority edge case, matching your reporting
posture to the relationship and severity makes the report easier to read and act
on.

<!-- markdownlint-disable MD013 -->

| Posture                         | When to use                                                                                                                                     | What leads                                                                                         | What you intentionally omit                                                                         |
| :------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- |
| **Forensic Report** *(Default)* | Unfamiliar queues; crashes, UI/rendering bugs, intermittent or device-specific failures that need a self-contained repro packet                 | Environment, logs, exact repro steps, attachments                                                  | Speculation outside `Analysis`                                                                      |
| **Role-Scoped Report**          | Ongoing peer relationship across clear role boundaries (e.g., impact-first from DevRel/PM/UX to library eng, or API-invariant from eng to docs) | The signal unique to your role (impact, ecosystem evidence, technical constraint), desired outcome | Prescriptions inside the receiving team's craft (fix architectures, internal tests, rewritten copy) |
| **Lightweight Note**            | Narrow, low-frequency, or defensive edge cases spotted during other work (typically low priority)                                               | 2–4 plain paragraphs with no formal headings                                                       | Multi-section template ceremony disproportionate to severity                                        |

<!-- markdownlint-enable MD013 -->

**Ask when ambiguous:** When drafting a bug for a close partner team or
cross-functional collaborators and the intended depth is unclear, ask the user
before writing whether they want a full forensic report, a role-scoped report,
or a lightweight note.

## Forensic Report Structure (Default)

To ensure clarity and reproducibility on standard defects, bug reports (e.g.,
`BUG.md`) should generally follow the structure below. Adapt sections as needed
based on available evidence (for example, when only a code fragment is available
rather than a full device capture).

### Description

This section should be factual and grounded in the attachments provided. It
should describe:

- What the bug is.
- The observable symptoms (e.g., crash, UI glitch).
- The context in which it occurs.
- **Triggering Code:** Include the specific application source code fragment
  that initiates the failing sequence. Keep inline snippets focused and
  substantially complete (e.g., the specific function body).
  - **Source Links:** Pair inline snippets with a **persistent link** (pinned
    commit SHA or repository permalink) whenever the repository is accessible to
    the tracker's audience (public links for public trackers; internal links for
    internal trackers).
  - **Privacy Boundary & Human Gate:** Treat all destination trackers as
    **public** unless explicitly designated as internal. Never post internal
    repository links, internal URLs, or confidential path structures to public
    trackers. You must obtain explicit human approval before including any code
    snippet originating from a private or local repository in a public bug
    report.
- **Log Correlation:** Explicitly link the triggering code line to the
  corresponding timestamped entry in the error log.

### Environment

Precise versioning allows for accurate reproduction and source code validation.
Include the fields relevant to the target system:

- **Platform / Device:** OS, runtime, or device model and API level (e.g.,
  "Pixel 9, Android 15", "Emulator, Wear OS 5", or "macOS 15, Python 3.13").
- **Build:** App version code, commit hash, or build artifact name (e.g.,
  `app-debug.apk`, release tag).
- **Libraries / Dependencies:** Key library or package versions involved in the
  bug (e.g., `androidx.work:work-runtime:2.10.0`). **Do not use "latest";**
  provide the exact version, including SNAPSHOT IDs or commit SHAs if running
  against a dev build.

### Impact

Briefly explain the implications of this defect to motivate the fix. Focus on
factual outcomes rather than emotional appeals.

- **Developer Experience:** Does this cause inconsistencies that reduce
  development velocity? Does it render automated tooling unreliable or difficult
  to maintain?
- **User Experience:** Is there a tangible performance degradation or functional
  blocker?

### Reproduction Statistics (Optional)

If the bug is intermittent, provide statistics on how often it occurs (e.g., "5
out of 10 times"). Note any patterns (e.g., alternating success/failure).

### Reproduction Steps

Detailed, step-by-step instructions to reproduce the bug.

- For user-visible bugs, lead with the cleanest end-user path (for example, from
  the app launcher or standard UI without `adb` or internal debug harnesses
  where possible) so a non-engineer can confirm the bug firsthand; when a
  specific device model, assistive setting, or `adb`/shell step is unavoidable,
  say why and how real users trigger it up front.
- Include specific shell commands or scripts where applicable.
- Mention any necessary conditions (e.g., specific device state, timing).

#### Expected Behavior

What should have happened if the system were working correctly.

#### Actual Behavior

What actually happened. This should align with the "Description" but can be more
specific about the immediate outcome of the reproduction steps.

### Error Log

Include the specific exception or error message identified in the logs.

If a full bug report archive is available, provide:

- **The Extraction Command:** The exact shell command required to extract the
  relevant log section from the ZIP.
- **Relevant Log Extracts:** Key lines from the output that demonstrate the
  defect, including full timestamps and error messages.

#### Example Inclusion

<!-- markdownlint-disable MD013 -->

> **Triggering Code:**
>
> [`MediaSyncWorker.kt` (Commit `a1b2c3d`)](https://github.com/example/project/blob/a1b2c3d/app/src/main/java/com/example/MediaSyncWorker.kt#L42-L46):
>
> ```kotlin
> override suspend fun doWork(): Result {
>     return decodeCachedFrame(inputData.getString("frame_id")!!)
> }
> ```
>
> **Log Extraction Command:**
>
> ```bash
> # Extracting the reproduction window from bugreport-20260106.zip
> unzip -p "bugreport-20260106.zip" $(unzip -l "bugreport-20260106.zip" | grep -E "bugreport-|dumpstate-" | grep ".txt" | awk '{print $NF}' | head -n 1) | perl -ne 'print if /START_REPRO/ .. /END_REPRO/'
> ```
>
> **Relevant Log Extract:**
>
> ```text
> 01-06 11:13:46.066 10043 32234 32234 E MediaSyncWorker: Failed to decode cached frame for com.example.mediaplayer/.MediaSyncWorker
> 01-06 11:13:46.066 10043 32234 32234 E MediaSyncWorker: java.lang.IllegalArgumentException: Unsupported frame format tag: 224
> ```

<!-- markdownlint-enable MD013 -->

### Workaround (If available)

Any known methods to avoid or mitigate the bug.

### Analysis (Optional)

This is the only section where **speculation** and **technical investigation**
are permitted.

- Hypothesize about root causes (e.g., race conditions, memory leaks).
- **Library Investigation:** Reference specific library source code fragments or
  internal implementation details that explain _why_ the factual sequence
  described above led to a failure.
- Discuss potential fixes or architectural implications.

## Role-Scoped and Lightweight Reports

When filing to teammates you work with closely across clearly defined role
boundaries—or raising a narrow low-priority edge case—including every piece of
investigation you uncovered can work against the goal of the report.

The core rule is symmetric across roles: **lead with the signal unique to your
role, give just enough context in the receiving team's domain to orient them,
and state the desired outcome—leaving the solution inside their domain up to
them.**

### Why Omitting Useful Detail Works

- **Lead with the signal unique to your role:** Owning teams already know their
  own internals and craft. You add the most value by bringing evidence or
  constraints from *your* vantage point—such as field patterns across real apps,
  an API invariant that breaks existing docs, or a user journey failure—that the
  receiving team cannot easily see on their own.
- **Avoid "backseat craft" defensiveness:** Handing close peers a 300-line
  report packed with internal unit-test suites, private-helper nits, and
  multi-option fix specs (or, in reverse, rewriting an entire tutorial inside a
  docs bug) reads like an adversarial audit. Even when every fact is accurate,
  it shifts the thread from agreeing on the problem to debating your patch.
- **Leave solution ownership with the owning team:** Point briefly to the
  relevant code, doc, or surface (just enough to orient) and describe the
  desired outcome rather than dictating how to build or phrase it. Respecting
  ownership builds goodwill for harder design conversations later.
- **Match ceremony to severity—and keep omitted detail separately:** Full formal
  headings on a rare low-priority edge case signal poor calibration and spend
  relationship capital you want for high-impact issues. Omitting deep forensics,
  test reproductions, or trade-off analyses from the ticket does not mean
  discarding them: keep them in a companion working document or local notes so
  they are ready if the owning team asks follow-up questions.

### What Each Side Owns

<!-- markdownlint-disable MD013 -->

| Direction                                           | Lead with (your lane)                                      | Leave open (their lane)                                          |
| :-------------------------------------------------- | :--------------------------------------------------------- | :--------------------------------------------------------------- |
| **DevRel / Partner Eng / PM → Library or Platform** | Developer/user impact, ecosystem evidence, review friction | Internal architecture, exception hierarchy, internal test suites |
| **Library / Platform Eng → Docs / DevRel**          | API invariants, breaking changes, subtle runtime hazards   | Tutorial structure, pedagogy, sample UX, prose style             |
| **UX / Security / QA → Product Eng**                | User journeys, risk models, observable failure criteria    | Internal state machines, schema design, patch implementation     |

<!-- markdownlint-enable MD013 -->

### General Structure and Guardrails

Keep a role-scoped report to roughly one page (~60–90 lines) using a clean,
understated arc:

`Summary` → `[Your Role's Signal]` → `Relevant Code / Surface` →
`Desired Outcome`

- **Let brevity carry the light touch:** Avoid over-hedged headings (*"Brief
  Pointer to Where This Seems to Come From"*); use neutral, confident headings
  like `Relevant Code`, `Affected Docs`, or `Ecosystem Evidence`.
- **Avoid "gotcha" framing:** Do not call out *"contradicts its own docs"*,
  nitpick private-helper annotations, or single out mistakes in the owning
  team's own sample code.
- **Trim prescriptions, not proof:** Omit internal test harnesses, exhaustive
  audits, and implementation mandates—never omit the factual evidence showing
  what breaks or who is affected.

### Worked Example: DevRel or Partner Eng → Library Maintainers

When filing an API ergonomics or contract bug from a DevRel or partner
engineering perspective, the general arc maps concretely to five short sections:

- **Summary:** Two or three sentences stating the problem developers or users
  hit and why it matters now (for example, before an API freeze or release).
- **Developer / User Impact:** Two or three concrete bullets describing what
  breaks from the caller's or user's perspective, in plain English.
- **Ecosystem Evidence:** Real-world examples, aggregate counts across audited
  apps, or concrete friction seen in code reviews and support threads. Keep the
  closing takeaway calm and understated.
- **Relevant Code:** Two or three short bullets pointing to the specific public
  or internal entry points involved—enough to orient an engineer in seconds,
  without line-by-line forensic commentary.
- **Desired Outcome:** Short outcome bullets describing how the contract should
  behave for callers or users, leaving the implementation design open to the
  owning team.

**DON'T (Prescriptive audit and "gotcha" tone for a peer team):**

> ### Root Cause and Suggested Fix
>
> `SyncClient.refreshAll()` contradicts its own docs and even breaks your team's
> internal sample (`DemoSync.kt`). `SyncClientImpl.kt:118` wraps the RPC in
> `withTimeout(10.seconds)`, leaking `TimeoutCancellationException`. Because
> `CancellationException` extends `IllegalStateException` on the JVM, you must
> not catch raw `RuntimeException`. Replace `withTimeout` with
> `withTimeoutOrNull`, introduce a new public `SyncRefreshException` class, and
> add the following 60-line unit test to `SyncClientImplTest.kt`: ...

**DO (Role-scoped, collegial, and outcome-oriented):**

> ### Developer Impact
>
> Developers following standard Kotlin coroutine guidance write
> `catch (e: CancellationException) { throw e }` so they do not swallow real
> cancellation. Because `SyncClient.refreshAll()` throws
> `TimeoutCancellationException` (a subclass of `CancellationException`) when a
> sync times out at 10 seconds, a slow backend looks identical to caller
> cancellation—aborting surrounding app work or cancelling background worker
> retries.
>
> ### Ecosystem Evidence
>
> Across 25 client apps reviewed, 8 rethrow `CancellationException` around
> `refreshAll()`, including two internal apps that later had to add custom
> `ensureActive()` wrappers and explanatory comments after review confusion.
> Since even internal teams with source access run into this, handling it in the
> library before Beta would save external developers from having to work around
> it from docs alone.
>
> ### Relevant Code
>
> - `SyncClientImpl.push()` wraps the RPC call in `withTimeout(10.seconds)`,
>   allowing `TimeoutCancellationException` to propagate out of `refreshAll()`.
>
> ### Desired Outcome
>
> Before the Beta freeze, a backend timeout should not look like caller
> cancellation to standard `catch (e: CancellationException) { throw e }` code
> (via whichever exception or fallback contract fits the library best).

### Lightweight Note (Low-Priority Edge Cases)

For narrow, infrequent, or defensive edge cases spotted while investigating
something else:

- Write **2–4 short plain-English paragraphs with no formal headings** (~15–30
  lines).
- Open directly with the observation (omit chatty greetings like *"Hey folks —"*
  in issue trackers; reserve those for informal chat messages).
- State the concrete consequence plainly—especially when the edge case still
  produces an error either way (for example, failing in milliseconds so a
  background handler can finish cleanly instead of blocking until an OS timeout
  triggers an ANR).
- List the relevant code spots in a few brief bullets and close with a relaxed,
  open-ended sentence.
- **Calibrate before filing:** If an edge case is purely theoretical and has not
  been observed in the field (such as rare disk corruption on an atomic store),
  consider whether a quick chat ping is better than filing a tracker ticket at
  all.

### When Not to Trim

Do **not** switch to a role-scoped or lightweight posture when reporting runtime
crashes, visual or layout regressions, intermittent timing/device failures, or
issues in unfamiliar external trackers. Whenever engineers cannot verify or
reproduce the defect without exact versions, logs, captures, and step-by-step
instructions, use the full **Forensic Report** structure.

## Attachments

Evidence validates findings. Ideally, a bug report should include the following,
though availability may vary. These files should be placed in the same directory
as the bug report document.

### Diagnostic Logs & Captures (When Applicable)

- `bugreport.zip` (or similar diagnostic bundle): On Android/mobile, the
  captured system bug report containing logs, thread dumps, and device
  properties; for CLI or backend issues, the relevant log or trace archive.

### Recommended Files

- **Build Artifact**: The specific build used to reproduce the bug (e.g., an APK
  such as `app/build/outputs/apk/debug/app-debug.apk`, binary archive, or
  container image tag) so the exact build is unambiguous.
- **Full Reproduction Source Files**: While short triggering snippets belong
  inline in the Description, attach complete source files (e.g.,
  `MainActivity.kt` or `build.gradle.kts`) when a full file reproduction is
  required. Avoid placing full source files exceeding ~30 lines directly into
  the main issue body.

### Visual Evidence (Recommended for UI/Interaction Bugs)

- `repro.png`: A screenshot showing the bug (e.g., visual glitch, error screen).
- `repro.mp4`: A screen recording showing the interaction leading up to the bug.

### Naming Conventions

- Filenames should be descriptive but concise.
- Avoid adding a separate textual description for an attachment unless the
  filename is ambiguous.
- **Ambiguity Rule:** If multiple files of the same type are attached (e.g.,
  multiple screenshots), ensure their filenames clearly distinguish them (e.g.,
  `repro_step1.png`, `repro_step2.png`). Only add a brief description (max 40
  chars) in the bug report if strictly necessary to clarify the difference.

## Summary Checklist

Before finalizing a bug report, verify that:

- [ ] **Posture fits the audience and severity:** Default to a full forensic
  report for crashes, visual bugs, intermittent failures, and unfamiliar queues;
  use a role-scoped report or lightweight note when working with peer teams
  across clear role boundaries or raising narrow low-priority edge cases.
- [ ] **Omitted detail is preserved elsewhere:** For role-scoped or lightweight
  reports, deep forensics, test sketches, and fix trade-offs live in companion
  notes rather than being discarded or dumped into the ticket.
- [ ] All claims in Description, Actual Behavior, and Error Log are strictly
  factual and grounded in evidence.
- [ ] For forensic reports, environment specifications list exact versions,
  commit SHAs, or build artifact names (no "latest"), and reproduction steps
  include any required device states or timing conditions.
- [ ] Triggering code snippets are paired with persistent source links (e.g.,
  pinned commit SHAs or repository permalinks) when accessible to the tracker's
  audience.
- [ ] Privacy Gate Passed: Public bug reports contain no internal repository
  URLs, confidential path structures, or unapproved private code snippets.
- [ ] Hypotheses and root-cause speculations are strictly isolated to the
  optional `## Analysis` section (or omitted in role-scoped reports).
