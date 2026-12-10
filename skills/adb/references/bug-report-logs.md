# Bug Report Logs and State

Guidelines for capturing text and state evidence—`logcat`, `dumpsys` snapshots,
device provenance, and `adb bugreport` archives—to accompany bug reports.

Text and state captures are the **raw ground truth** primarily consumed by
agents and engineers to isolate timelines and root causes. For UI or interaction
defects, pair these files with
[Bug Report Visuals and Annotated Screencasts](bug-report-visuals.md).

## Contents

- [Timeline Markers and Correlation](#timeline-markers-and-correlation)
- [Continuous Background Logging](#continuous-background-logging)
- [State Snapshots (`dumpsys`) and Provenance](#state-snapshots-dumpsys-and-provenance)
- [Execution Workflow and Verification](#execution-workflow-and-verification)
- [Before/After Parity and File Naming](#beforeafter-parity-and-file-naming)

## Timeline Markers and Correlation

Inject high-priority markers into the device log buffer to delimit the exact
reproduction window, and preserve wall-clock timestamps (`-v threadtime` or ISO
timestamps) wherever logs are captured:

```bash
# Mark start of reproduction
adb-log "START_REPRO: <Bug Description> $(date +%H:%M:%S)"

# Raw fallback if scripts/ is unavailable
adb exec-out log -p f -t "BugReportMarker" "START_REPRO"
```

- **Sync anchor with screen recordings:** `adb-screenrecord` automatically logs
  a fatal `screenrecord` marker (`screen recording to <file>`) when recording
  begins. Start `adb-screenrecord` right after `START_REPRO`, capture `dumpsys`
  snapshots immediately while the bug is visible (before `END_REPRO`), and
  record with the live device clock intact (do **not** enable `adb-demo` during
  bug capture) so video offsets align directly with `logcat` timestamps.

## Continuous Background Logging

For longer reproductions where the ring buffer might rotate, stream logs
continuously to the host with wall-clock timestamps:

```bash
# 1. Clear buffers and start background capture (-b all includes events)
adb logcat -c && adb logcat -b all -v threadtime > before_logcat.txt & LOGCAT_PID=$!

# 2. Mark start, reproduce, capture dumpsys, mark end
adb-log "START_REPRO"
# ... perform reproduction steps ...
adb-log "END_REPRO"

# 3. Stop background capture
kill "$LOGCAT_PID"
```

> [!IMPORTANT] **Ephemeral Subshells**: Where each command runs in a subshell
> that reaps background children on exit, `adb logcat ... &` dies immediately.
> Use a background task mode, bound capture in one call
> (`timeout 30s adb logcat -b all -v threadtime > before_logcat.txt`), or
> enlarge the ring buffer (`adb logcat -b all -G 16M && adb logcat -b all -c`)
> and dump afterward (`adb logcat -b all -v threadtime -d > before_logcat.txt`).

## State Snapshots (`dumpsys`) and Provenance

Logs show transitions; `dumpsys` captures the exact OS and process state at the
failing beat. Capture relevant slices right when the bug reproduces alongside a
brief device/build header:

```bash
# Device model, API level, build fingerprint, and app version
adb-device-properties > before_dumpsys.txt
adb exec-out dumpsys package <PACKAGE> | grep -E 'versionName|versionCode' >> before_dumpsys.txt

# Targeted state snapshots (pick what matches the defect)
adb exec-out dumpsys activity services <PACKAGE> >> before_dumpsys.txt
adb exec-out dumpsys notification --noredact >> before_dumpsys.txt
adb exec-out dumpsys activity service WearableService >> before_dumpsys.txt
adb exec-out dumpsys jobscheduler >> before_dumpsys.txt
```

(`packagename dumpsys|services|jobscheduler|logcat <PACKAGE>` also wraps common
per-package queries.)

## Execution Workflow and Verification

1. **Clear and mark start:** `adb logcat -c`, then `adb-log "START_REPRO"`.
1. **Start visual capture (if UI-visible):** Run `adb-screenrecord` to a host
   file (see [Bug Report Visuals](bug-report-visuals.md)).
1. **Reproduce the defect** using the cleanest consumer-level path.
1. **Snapshot state:** Dump relevant `dumpsys` output while the failing state is
   still present.
1. **Mark end and capture archive:** `adb-log "END_REPRO"`, stop recording, and
   run `adb bugreport` when a full system archive is needed.

Extract and verify the marked reproduction window from a generated bug report
archive:

<!-- markdownlint-disable MD013 -->

```bash
unzip -p "bugreport.zip" "$(unzip -l "bugreport.zip" | grep -E "bugreport-|dumpstate-" | grep ".txt" | awk '{print $NF}' | head -n 1)" | perl -ne 'print if /START_REPRO/ .. /END_REPRO/'
```

<!-- markdownlint-enable MD013 -->

## Before/After Parity and File Naming

When verifying a fix, keep the **before** and **after** evidence packages
strictly comparable: use the same device and OS build, identical starting state
and input sequence, and the exact same `dumpsys` probes. Use matched prefixes so
agents and reviewers can pair every artifact cleanly (for example,
`before_logcat.txt`, `before_dumpsys.txt`, `before_raw.mp4`,
`before_annotated.mp4` alongside `after_*`).
