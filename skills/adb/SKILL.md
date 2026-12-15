---
name: adb
description: >-
  Controls Android and Wear OS devices over ADB with helper scripts for
  screenshots (adb-screenshot), raw and annotated screencasts
  (adb-screenrecord), bug-report log and dumpsys capture, Wear OS tiles and
  widget trays, WearableService inspection, package operations, UI dumps, and
  device settings. Use when automating Android devices, debugging Wear OS
  watches, taking screenshots, recording raw or annotated before/after
  screencasts, capturing bug-report evidence (logcat, dumpsys, bugreport),
  managing tiles or tray widgets, or inspecting device state.
compatibility: >-
  Requires adb. Some scripts require magick (ImageMagick), scrcpy, ffmpeg, or
  jq. Designed for filesystem-based agents with bash access.
---

# Android ADB

Helper scripts live on `$PATH` (or under `<skill-dir>/scripts/<tool>`). When
multiple devices are connected, pass `-s SERIAL` (or `--serial SERIAL`)
**before** other arguments, or set `ANDROID_SERIAL` (`-s` wins).

Run `<tool> --help` for full options. If `--help` is blocked, search
[Command Index](references/command-index.md) with `grep`. For simple raw `adb`
one-liners (logcat, VIEW intents, Show touches), see
[Raw ADB Commands](references/command-index.md#raw-adb-commands).

## Screenshots: Use `adb-screenshot`, Not Raw `screencap`

Use `adb-screenshot` for every Android and Wear OS screenshot instead of raw
`adb shell screencap` or `adb exec-out screencap`.

Raw `screencap` routinely produces broken or misleading captures: it grabs black
or dim frames when the screen is asleep or in ambient mode, leaves square
corners on round Wear OS displays, and corrupts PNG bytes if run via `adb shell`
without `exec-out`. `adb-screenshot` handles all of these automatically and
supports the common flags:

- `adb-screenshot -o /tmp/out.png` — save to a specific path (default:
  timestamped file in CWD)
- `adb-screenshot -` — write PNG bytes to `stdout`
- `adb-screenshot --no-wake -o /tmp/aod.png` — capture Wear OS Ambient / AOD
  without waking the screen
- `adb-screenshot -s SERIAL ...` — target a specific device

## Tool Index

### Media, UI, and Device Inspection

- **`adb-screenshot`** — Screenshot helper (see above).
- **`adb-screenrecord`** — Records the screen (`scrcpy` by default;
  auto-switches to raw frame streaming + `ffmpeg` on Samsung Wear OS watches).
- **`adb-uihierarchy`** — Dumps UI hierarchy XML with bounded timeout and
  `--compressed` fallback so animated screens do not hang.
- **`adb-currentfocus`** — Shows focused package, activity, or detected UI
  toolkit (`--toolkit`, `--details`, `--json`).
- **`adb-activities [PACKAGE]`** — Lists activities tagged by category
  (`--launcher-only`, `--tv-only`, `--settings-only`, `--all`).
- **`adb-device-properties`** / **`adb-battery-stats`** / **`adb-log`** — Device
  model/API/display properties, battery stats, and system log markers.

### Packages and Emulator Pairing

- **`packagename <cmd> <PACKAGE>`** — Package helper (`launch`, `force-stop`,
  `uninstall`, `clear-cache`, `pull`, `tiles`, `dumpsys`, `services`, `logcat`,
  `jobscheduler`).
- **`adb-packages`** — Lists installed packages.
- **`adb-wear-pair [--status]`** — Headlessly pairs a phone emulator with a Wear
  OS emulator over TCP port `5601` (emulators only; physical devices are not
  supported). Only the phone needs a `userdebug` image with Google Play services
  (`google_apis` or `google_apis_ps16k`, not `google_apis_playstore` or AOSP
  `default`); the watch emulator stays unrooted (including signed API 36+ Wear
  OS images).
  - **Works:** Sideloaded APKs, Google Play services APIs (Wear Data Layer,
    Location, Maps, FCM), and automated UI/CI tests.
  - **Limitations:** Play Store flows (Billing, Integrity, Play-triggered watch
    installs), companion-app UX (OOBE, notification bridging settings,
    backup/restore), real Bluetooth, and root-blocking apps are unsupported.
    Re-run after an `adb` restart or emulator reboot to restore the TCP bridge.
- **Wear OS Data Layer:**
  `adb exec-out dumpsys activity service WearableService`.

### Wear OS Tiles and Widget Tray

- **`adb-tile-add [--type FULLSCREEN|LARGE|SMALL] <COMPONENT>`** — Adds a tile
  or Glance widget (default `LARGE`; `FULLSCREEN` for full-screen tile).
  `Index=[0]` means added at the **first position** (pushing others down), not
  overwriting.
- **`adb-tile-switch <INDEX>`** — Switches to a carousel slot.
- **`adb-tiles`** — Lists installed tiles (`C` in prefixes like `UTWC` means in
  the carousel).
- **`adb-tile-remove <COMPONENT>`** — Removes a tile from the SysUI carousel.
- **`adb-tile-dump -o widget.rc <ID>`** — Exports a tray widget's Remote Compose
  (`.rc`) doc and prints its rendering context JSON.
- **`adb-watchface-set`** / **`adb-complication-update`** — Sets the active
  watch face or triggers a complication update via `DEBUG_SYSUI`.

**Widget tray (`--vertical`):** Passing `--vertical` to `adb-tile-add`,
`adb-tile-remove`, and `adb-tiles` targets the standalone renderer's vertical
tray (`WidgetTrayActivity`, `LARGE`/`SMALL` only, numeric IDs from `10001`, up
to `25` widgets; `--vertical --all` clears the tray):

- `adb-tile-add --vertical` and `adb-tile-remove --vertical <ID|COMPONENT>` work
  on all tray builds (including `1.6.5.41.*` `.emu` builds where `Log.d` is
  stripped).
- `adb-tiles --vertical`, `adb-tile-remove --vertical --all`, and
  `adb-tile-dump` require renderer `>= 1.6.6.13` (`GET_WIDGETS` /
  `DUMP_RC_DOC`).
- `adb-tile-dump` requires root (`adb root` or `su` on `userdebug` builds);
  `user` builds cannot export `.rc` files.

### Display and Demo Mode

- **`adb-demo on|off`** — Clean status bar, fixed `16:20` clock, show touches,
  long screen timeout. Use only for docs or permanent screenshots; default to
  leaving the live clock and status bar untouched for debugging and bug evidence
  (see [Bug Report Visuals](references/bug-report-visuals.md)).
- **`adb-fontscale get|set default|large|NUMBER`** — Gets or sets system font
  scale.
- **`adb-theme`** — Gets or sets system theme (requires Wear OS 6+ / API 36+).
- **`adb-settings-theme`** — Opens theme settings (requires root/debuggable
  build).

## Non-Obvious Gotchas

- **Debug broadcasts and `uid=2000`:** Tile commands rely on
  `com.google.android.wearable.app.DEBUG_SURFACE`, which may be unavailable on
  production builds. Unrooted `adb shell` runs as `uid=2000`
  (`com.android.shell`), so non-exported or `signature`-protected receivers
  reject `am broadcast` unless elevated with `adb root` or `su 0`.

## Reference Material

Load only when needed:

- [Command Index](references/command-index.md) — Auto-generated `--help` for
  bundled scripts plus
  [Raw ADB Commands](references/command-index.md#raw-adb-commands).
- [Bug Report Logs and State](references/bug-report-logs.md) — Text and state
  evidence for agents and engineers (`logcat` markers/timestamps, `dumpsys`
  snapshots, provenance, `adb bugreport`, and video-to-log sync anchors).
- [Bug Report Visuals and Annotated Screencasts](references/bug-report-visuals.md)
  — Raw captures (`adb-screenshot`, `adb-screenrecord`) for agents, demo-mode
  vs. live-clock guidance, and human-facing annotated before/after screencasts
  (walkthrough craft, burned-in `ffmpeg` overlays, and frame QA).
- [Troubleshooting](references/troubleshooting.md) — Connection issues, missing
  dependencies, and Wear OS quirks.
