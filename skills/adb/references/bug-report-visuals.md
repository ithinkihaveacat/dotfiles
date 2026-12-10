# Bug Report Visuals and Annotated Screencasts

Guidelines for capturing visual evidence—screenshots, raw screen recordings, and
human-facing annotated screencasts—to accompany bug reports, PRs, and reviews.

Visual evidence serves two audiences; always preserve both when producing an
annotated cut:

- **Raw captures (`*_raw.mp4`, `*.png`)** — Unaltered ground-truth device feeds
  for **agents and engineers** to inspect and correlate against
  [Bug Report Logs and State](bug-report-logs.md).
- **Annotated screencasts (`*_annotated.mp4`)** — Presented walkthroughs for
  **humans** (bug reports, PR descriptions, stakeholder readouts).

## Contents

- [Demo Mode vs. Live Device State](#demo-mode-vs-live-device-state)
- [Raw Visual Capture](#raw-visual-capture)
- [When to Annotate vs. Keep Raw-Only](#when-to-annotate-vs-keep-raw-only)
- [Walkthrough Craft and Before/After Parity](#walkthrough-craft-and-beforeafter-parity)
- [Annotation Layout, Encoding, and Verification](#annotation-layout-encoding-and-verification)

## Demo Mode vs. Live Device State

Fork status-bar setup strictly by intent—**default to leaving the live clock and
status bar alone**:

- **Debugging and bug evidence (default):** Do **not** run `adb-demo on`. Demo
  mode freezes the clock at `16:20` (breaking visual-to-`logcat` timestamp
  correlation) and hides notifications/Wi-Fi indicators (which can mask the very
  status-bar or ongoing-chip symptoms under investigation). `adb-screenrecord`
  already wakes the display and enables `show_touches` temporarily on its own.
- **Documentation or permanent screenshots:** Use `adb-demo on` when you want a
  clean, uniform status bar and fixed clock for lasting docs or marketing
  visuals, then restore with `adb-demo off`.

## Raw Visual Capture

- **Screenshots:** Use `adb-screenshot -o before.png` (never raw
  `adb shell screencap`; handles wake, round Wear OS masking, and clean PNG
  bytes; pass `--no-wake` for AOD).
- **Screen recordings:** Use `adb-screenrecord -o before_raw.mp4` (note: takes a
  **host** file path, not `/sdcard/`). It automatically logs a `screenrecord`
  sync marker in `logcat`, turns on `show_touches`, and handles Wear OS circular
  masking and `+faststart` MP4 headers.
- **Preserve both cuts:** Keep the unaltered raw capture (`*_raw.mp4`) as
  ground-truth evidence and reusable source material, and render the annotated
  cut (`*_annotated.mp4`) from it. Lead reports and PRs with the annotated
  version while keeping or linking the raw file alongside it.

## When to Annotate vs. Keep Raw-Only

- **Default to an annotated cut** when the video goes into a bug report, PR
  description, or stakeholder readout and the defect involves small UI
  indicators (such as a watch-face ongoing chip), multi-step triggers, silent
  state transitions, or a before/after comparison. Raw `480×480` watch captures
  force reviewers to pause and scrub to spot subtle defects.
- **Keep raw-only** for quick internal debugging or immediately obvious
  single-step crashes where callouts add no clarity.
- **Skip video when there is no clean visual surface:** For internal state
  corruption, battery/memory leaks, or invisible race windows, rely on
  [Bug Report Logs and State](bug-report-logs.md), executable regression tests,
  and a clear Plain English impact summary.

## Walkthrough Craft and Before/After Parity

- **Aim for consumer-level reproducibility:** Picture a non-technical reader
  holding consumer hardware—with no `adb`—trying to replicate the video to see
  the bug firsthand. Walk through the cleanest path from the launcher using only
  taps, swipes, and physical controls that exist on the shown device. Avoid
  `adb` shortcuts such as `am start` or `KEYCODE_BACK`, which can alter
  lifecycle behavior (e.g., root-task `moveTaskToBack` vs. `finish()`). Show
  *what* to tap or press and *when* alongside what to watch for. When a specific
  device model, assistive setting, or `adb` step is genuinely unavoidable (such
  as fast-forwarding an idle timeout), state that plainly in the main step—
  including how real users hit it—rather than disguising it or burying it in a
  footer.
- **Keep before/after captures strictly comparable:** Record `before` and
  `after` on the same device and OS build, from the identical starting state,
  following the identical input sequence, paired with matching text evidence
  (`before_*` / `after_*`) from [Bug Report Logs and State](bug-report-logs.md).
- **Write for a viewer who does not know the subsystem:** Use Plain English for
  titles, badges, steps, and callouts—keep essential Android/Wear terms, but
  drop internal flags, formal-methods jargon, and meta-labels (such as "100%
  human input"). Capture on recent OS/hardware when practical, label titles and
  badges with the **latest affected OS version** rather than a legacy range
  (such as *"4+"*), and ground the walkthrough in the real app and user
  scenario.

## Annotation Layout, Encoding, and Verification

- **Pair the live screen with clear callouts and reading time:** Place the live
  recording at native scale (or side-by-side **Before vs. After**) beside a
  synced step checklist, **Expected vs. Actual** or live service/notification
  state cards, and subtle on-screen visual highlights (callout rings, tap cues,
  and a zoomed inset loupe for tiny watch-face icons). Insert brief reading
  holds (`2–5s`) on the trigger beat and final bug frame so viewers can read
  callouts without pausing.

- **Burn overlays into video frames:** Composite overlays directly onto the
  video (for example via transparent-cutout HTML/SVG overlays composited with
  `ffmpeg`) rather than soft `.srt`/`.vtt` subtitles, which most web video
  players and issue trackers ignore.

- **Ensure browser-playable output:** When converting raw
  `adb shell screenrecord` captures (which embed Android `mett` metadata
  streams) or rendering final annotated cuts, force clean H.264 `yuv420p` with
  faststart headers:

  ```bash
  ffmpeg -y -i raw.mp4 -map 0:v:0 -c:v libx264 -pix_fmt yuv420p -movflags +faststart -an out.mp4
  ```

- **Inspect rendered frames before sharing:** Extract PNG frames across key
  beats and phase boundaries and check alignment, legibility, and zero
  blank-overlay flashes before sharing.
