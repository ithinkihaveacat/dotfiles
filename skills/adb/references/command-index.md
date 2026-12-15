# Command Index

<!-- markdownlint-disable MD013 -->

## Contents

- [Device Basics](#device-basics)
- [Media Capture](#media-capture)
- [Tile Management (Wear OS)](#tile-management-wear-os)
- [Activity Discovery](#activity-discovery)
- [Package Operations](#package-operations)
- [Raw ADB Commands](#raw-adb-commands)
- [System & Dumpsys](#system--dumpsys)
- [Display & Demo Mode](#display--demo-mode)

## Device Basics

### `scripts/adb-device-properties`

**Purpose**: Show key device properties (model, manufacturer, release, SDK,
display resolution and density). **Dependencies**: `adb` **Usage**:
`scripts/adb-device-properties` **Raw Command**:

```bash
adb exec-out getprop ro.product.model
adb exec-out getprop ro.product.manufacturer
adb exec-out getprop ro.build.version.release
adb exec-out getprop ro.build.version.sdk
```

### `scripts/adb-log`

**Purpose**: Write a message to the Android system log. **Dependencies**: `adb`
**Usage**: `scripts/adb-log MESSAGE` **Raw Command**:

```bash
adb exec-out log -p f -t TAG MESSAGE
```

## Media Capture

### `scripts/adb-screenshot`

**Purpose**: Take a screenshot. Applies circular mask if display is square (Wear
OS). **Dependencies**: `adb`, `magick` **Usage**:
`scripts/adb-screenshot [--no-wake] [-o FILE] [OUTPUT_FILE]` **Raw Command**:

```bash
# Standard
adb exec-out "screencap -p" > output.png

# Wear OS (Square display masked to circle)
adb exec-out "screencap -p" | magick - \
  -alpha set -background none -fill white \
  \( +clone -channel A -evaluate set 0 +channel \
     -draw "circle %[fx:(w-1)/2],%[fx:(h-1)/2] %[fx:(w-1)/2],0.5" \) \
  -compose dstin -composite output.png
```

### `scripts/adb-screenrecord`

**Purpose**: Record screen to video file. Automatically detects devices that
require raw frame streaming (e.g., Samsung Wear OS watches) and uses ffmpeg for
capture, while defaulting to scrcpy for standard devices. Use `--raw` or
`--no-raw` to manually override. **Dependencies**: `adb`, `scrcpy` (for standard
devices), `ffmpeg` (for raw capture) **Usage**:
`scripts/adb-screenrecord [OPTIONS] [FILE]` **Raw Command**:

```bash
# Standard devices (scrcpy)
scrcpy --no-audio --no-window -r output.mp4

# Raw frame streaming (Samsung Wear OS watches / fallback)
adb exec-out screenrecord --output-format=raw-frames --size SIZE --bit-rate BITRATE - | ffmpeg -f rawvideo -vcodec rawvideo -s SIZE -pix_fmt rgb24 -use_wallclock_as_timestamps 1 -vsync 0 -i - -an -c:v libx264 -pix_fmt yuv420p -y output.mp4
```

## Tile Management (Wear OS)

### `scripts/adb-tile-add`

**Purpose**: Add a tile or widget component for debugging (SysUI horizontal
carousel by default, or standalone renderer `WidgetTrayActivity` with
`--vertical`). **Dependencies**: `adb`

<!-- generated: ../scripts/adb-tile-add --help -->

```text
Usage: adb-tile-add [OPTIONS] COMPONENT_NAME

Adds a tile provided by COMPONENT_NAME to the carousel. The script automatically
shows the tile after it has been added (no separate call to adb-tile-switch is
needed).

Arguments:
  COMPONENT_NAME  A string composed of the package name and a class in that
                  package, for example:
                  com.example.wear.tiles/com.example.wear.tiles.PreviewTileService

Options:
  -s, --serial SERIAL
                  Target device serial; must precede arguments or commands.
  --vertical      Add the widget to the standalone renderer's vertical carousel
                  (WidgetTrayActivity) instead of the SysUI horizontal carousel.
                  Requires the .emu, .exp, or .dev renderer flavor.
  --type TYPE     Tile type: FULLSCREEN, LARGE (default), or SMALL. Only applies
                  to tiles supporting the BIND_WIDGET_PROVIDER intent (e.g.,
                  Glance-based tiles). With --vertical, only LARGE and SMALL are
                  supported.
  --no-show       Do not show the tile after adding it
  --wait          Wait for the tile to be visible (default); exit 1 if that is
                  not confirmed within 15 seconds
  --no-wait       Do not wait for visibility (return immediately)
  --help          Display this help message and exit

Environment:
  ANDROID_SERIAL  Serial number of device to connect to (see 'adb devices -l').
                  The --serial option takes precedence when both are set.

Examples:
  adb-tile-add com.google.android.wearable.shell/.weather.WeatherTileService
  adb-tile-add --type LARGE com.google.example.wear_widget/.HelloWidgetService
  adb-tile-add --vertical --type SMALL com.google.example.wear_widget/.HelloWidgetService
  adb-tile-add --no-show com.google.example.wear_widget/.HelloWidgetService

Note on Output:
  In default SysUI carousel mode, the script extracts the tile index from the
  system broadcast output (e.g., 'Index=[0]'). 'Index=[0]' means the tile was
  added to the first position in the carousel, pushing others down. It does not
  mean it overwrote previous tiles. Use 'adb-tiles' to list all installed tiles
  and see which are in the carousel.
  In --vertical mode, the script opens WidgetTrayActivity if needed, sends
  ADD_WIDGET to com.google.android.wearable.protolayout.renderer, and prints the
  assigned widgetId (e.g., 'Added/activated widget ID: 10001').
```

<!-- /generated -->

**Raw Command**:

```bash
# Default (SysUI horizontal carousel)
adb shell am broadcast \
  -a com.google.android.wearable.app.DEBUG_SURFACE \
  --es operation add-tile \
  --ecn component "com.example/.MyTileService" \
  --ei type 1

# Vertical carousel (--vertical, requires .emu/.exp/.dev renderer)
adb shell input keyevent KEYCODE_WAKEUP
adb shell am start -W -n com.google.android.wearable.protolayout.renderer/com.google.android.clockwork.prototiles.renderer.experimental.WidgetTrayActivity
adb shell am broadcast \
  -p com.google.android.wearable.protolayout.renderer \
  -a com.google.android.clockwork.prototiles.action.ADD_WIDGET \
  --es component "com.example/.MyWidgetService" \
  --es container_type "LARGE"
```

### `scripts/adb-tile-switch`

**Purpose**: Switch the active tile on the carousel by index. **Dependencies**:
`adb` **Usage**: `scripts/adb-tile-switch INDEX` **Raw Command**:

```bash
adb shell am broadcast \
  -a com.google.android.wearable.app.DEBUG_SYSUI \
  --es operation show-tile \
  --ei index INDEX
```

### `scripts/adb-tile-remove`

**Purpose**: Remove a tile from the SysUI carousel, or widgets from
`WidgetTrayActivity` by ID, component, or all (`--vertical`). **Dependencies**:
`adb`; `jq` for `--vertical`

<!-- generated: ../scripts/adb-tile-remove --help -->

```text
Usage: adb-tile-remove [OPTIONS] COMPONENT_NAME
       adb-tile-remove --vertical WIDGET_ID
       adb-tile-remove --vertical --all

Removes a tile from the SysUI carousel, or widgets from the standalone
renderer's vertical carousel (--vertical).

Arguments:
  COMPONENT_NAME  A string composed of the package name and a class in that
                  package, for example:
                  com.example.wear.tiles/com.example.wear.tiles.PreviewTileService
                  Every instance of the component is removed. With --vertical, a
                  short class name (e.g. WeatherWidgetService) is matched
                  case-insensitively against installed providers.
  WIDGET_ID       A numeric tray widget ID, as printed by 'adb-tiles --vertical'
                  or 'adb-tile-add --vertical'. Use it to remove one instance
                  when a provider has several.

Options:
  -s, --serial SERIAL
                  Target device serial; must precede arguments or commands.
  --vertical      Remove from the standalone renderer's vertical carousel
                  (WidgetTrayActivity) instead of the SysUI horizontal carousel,
                  opening it if needed. Requires the .emu, .exp, or .dev renderer
                  flavor.
  --all           With --vertical, remove every widget in the tray. Requires a
                  recent renderer.
  --help          Display this help message and exit

Environment:
  ANDROID_SERIAL  Serial number of device to connect to (see 'adb devices -l').
                  The --serial option takes precedence when both are set.

Examples:
  adb-tile-remove com.google.android.wearable.shell/.weather.WeatherTileService
  adb-tile-remove --vertical com.google.example.wear_widget/.HelloWidgetService
  adb-tile-remove --vertical 10001
  adb-tile-remove --vertical --all

With --vertical, each removal is reported on stderr (e.g. 'Removed widget ID:
10001' or 'Removed 2 widgets: COMPONENT'), and the exit status is 1 if no tray
widget matched.
```

<!-- /generated -->

**Raw Command**:

```bash
# Default (SysUI horizontal carousel)
adb shell am broadcast \
  -a com.google.android.wearable.app.DEBUG_SURFACE \
  --es operation remove-tile \
  --ecn component "com.example/.MyTileService"

# Vertical carousel (--vertical, by component or widgetId)
adb shell am broadcast \
  -p com.google.android.wearable.protolayout.renderer \
  -a com.google.android.clockwork.prototiles.action.REMOVE_WIDGET \
  --es component "com.example/.MyWidgetService"

# --vertical --all: list the tray, then remove each widgetId
adb shell am broadcast \
  -p com.google.android.wearable.protolayout.renderer \
  -a com.google.android.clockwork.prototiles.action.GET_WIDGETS
adb shell am broadcast \
  -p com.google.android.wearable.protolayout.renderer \
  -a com.google.android.clockwork.prototiles.action.REMOVE_WIDGET \
  --ei widget_id 10001
```

### `scripts/adb-tile-dump`

**Purpose**: Export the Remote Compose document (`.rc`) that
`WidgetTrayActivity` is rendering for a tray widget, and print its rendering
context (screen, container, theme) as JSON. **Dependencies**: `adb`, `jq`

<!-- generated: ../scripts/adb-tile-dump --help -->

```text
Usage: adb-tile-dump [OPTIONS] WIDGET

Exports a tray widget's Remote Compose document (.rc) and prints its rendering
context as JSON.

Arguments:
  WIDGET          A widget in the standalone renderer's vertical carousel
                  (WidgetTrayActivity): a numeric widget ID (see
                  'adb-tiles --vertical') or a component name. A component must
                  match exactly one tray widget; otherwise the matching widget
                  IDs are listed.

Options:
  -s, --serial SERIAL
                  Target device serial; must precede arguments or commands.
  -o, --output FILE
                  Write the document to FILE (default: widget-WIDGET_ID.rc in
                  the current directory). Parent directories are created.
  --help          Display this help message and exit

Environment:
  ANDROID_SERIAL  Serial number of device to connect to (see 'adb devices -l').
                  The --serial option takes precedence when both are set.

Examples:
  adb-tile-dump 10001
  adb-tile-dump -o weather.rc com.google.example.wear_widget/.WeatherWidgetService > weather.meta.json
  adb-tile-dump -o /tmp/w.rc 10001 | jq '.theme["WearM3.primary"]'

The JSON on stdout describes how the document was rendered: screen size and
density, container and content box sizes in dp and px, corner radius, font
scale, time zone offset, the dynamic Material 3 theme colors (theme), and
doc_size_bytes, which the saved file is checked against.

Requires a recent .emu, .exp, or .dev renderer; the tray is opened if needed.
Reading the document off the device requires root: 'adb root' on emulator
images that allow it, or su on userdebug builds. User builds cannot export
documents.
```

<!-- /generated -->

**Raw Command**:

```bash
adb shell am broadcast \
  -p com.google.android.wearable.protolayout.renderer \
  -a com.google.android.clockwork.prototiles.action.DUMP_RC_DOC \
  --ei widget_id 10001
# Reading the file needs root: `adb root` (emulator) or `su 0` (userdebug)
adb exec-out su 0 cat \
  /data/user/0/com.google.android.wearable.protolayout.renderer/cache/10001_rc_doc.rc > widget-10001.rc
```

### `scripts/adb-tiles`

**Purpose**: List tile and widget services and mark those in the SysUI carousel,
or list the widgets in `WidgetTrayActivity` (`--vertical`). **Dependencies**:
`adb`; `jq` for `--vertical`

<!-- generated: ../scripts/adb-tiles --help -->

```text
Usage: adb-tiles [OPTIONS]

Lists the tile and widget services/receivers installed on the connected device,
or the widgets in the standalone renderer's vertical carousel (--vertical).

Options:
  -s, --serial SERIAL
                  Target device serial; must precede arguments or commands.
  --vertical       List widgets in the standalone renderer's vertical carousel
                   (WidgetTrayActivity) instead, opening it if needed. Requires
                   a recent .emu, .exp, or .dev renderer. Cannot be combined
                   with the filter options below.
  --tiles-only     List only tile services
  --widgets-only   List only widget services
  --user-only      List only services from user-installed apps
  --system-only    List only services from system apps
  --carousel-only  List only services currently in the carousel
  --help           Display this help message and exit

Environment:
  ANDROID_SERIAL  Serial number of device to connect to (see 'adb devices -l').
                  The --serial option takes precedence when both are set.

Examples:
  adb-tiles
  adb-tiles --tiles-only
  adb-tiles --carousel-only
  adb-tiles --vertical
  adb-tiles --vertical | awk '$2 == "SMALL" { print $1 }'

Output format:
  [Source][Tile][Widget][Carousel] Component

  Source:   S (System) or U (User)
  Tile:     T or space
  Widget:   W or space
  Carousel: C or space

Output format (--vertical):
  WIDGET_ID TYPE COMPONENT

  WIDGET_ID is the ID accepted by 'adb-tile-remove --vertical' and
  'adb-tile-dump'; TYPE is LARGE or SMALL. Documents uploaded as raw .rc
  files appear with the UploadedDocWidget component.
```

<!-- /generated -->

**Raw Command**:

```bash
adb shell dumpsys wear_service
# (Requires parsing output)

# Vertical carousel (--vertical)
adb shell am broadcast \
  -p com.google.android.wearable.protolayout.renderer \
  -a com.google.android.clockwork.prototiles.action.GET_WIDGETS
```

### `scripts/adb-watchface-set`

**Purpose**: Set the current watch face on a Wear OS device. **Dependencies**:
`adb` **Usage**: `scripts/adb-watchface-set COMPONENT_NAME` **Raw Command**:

```bash
adb exec-out am broadcast -a com.google.android.wearable.app.DEBUG_SURFACE --es operation set-watchface --es watchFaceId COMPONENT_NAME
```

### `scripts/adb-complication-update`

**Purpose**: Trigger an update for a complication on a Wear OS device.
**Dependencies**: `adb` **Usage**:
`scripts/adb-complication-update COMPLICATION_ID` **Raw Command**:

```bash
adb exec-out am broadcast -a com.google.android.wearable.app.DEBUG_SYSUI --es operation complication_update --ei complication_id COMPLICATION_ID
```

## Activity Discovery

### `scripts/adb-activities`

**Purpose**: List activities on the device, tagged by category. By default shows
only user-installed apps, or activities in `PACKAGE` if specified.
**Dependencies**: `adb` **Usage**:

```bash
scripts/adb-activities [OPTIONS] [PACKAGE]
```

**Options**:

- `--launcher-only`: Show only launcher activities
- `--home-only`: Show only home/launcher app activities
- `--tv-only`: Show only TV/Leanback activities
- `--settings-only`: Show only settings/preference activities
- `--all`: Include system apps (default: user apps only)

**Category Tags** (in default output):

- `L` - Launcher (`android.intent.category.LAUNCHER`)
- `H` - Home (`android.intent.category.HOME`)
- `T` - TV/Leanback (`android.intent.category.LEANBACK_LAUNCHER`)
- `S` - Settings (`android.intent.category.PREFERENCE`)

**Examples**:

```bash
# List all activities from user apps with category tags
scripts/adb-activities

# Find launcher activities only
scripts/adb-activities --launcher-only

# Find TV/Leanback activities (useful for Android TV)
scripts/adb-activities --tv-only

# Include system apps
scripts/adb-activities --all
```

**Raw Command**:

```bash
# Query launcher activities
adb shell cmd package query-activities \
  -a android.intent.action.MAIN \
  -c android.intent.category.LAUNCHER

# Query TV/Leanback activities
adb shell cmd package query-activities \
  -a android.intent.action.MAIN \
  -c android.intent.category.LEANBACK_LAUNCHER

# Query settings activities
adb shell cmd package query-activities \
  -c android.intent.category.PREFERENCE

# List user-installed packages only
adb shell pm list packages -3
```

### `scripts/adb-uihierarchy`

**Purpose**: Dump the UI hierarchy to an XML file. **Dependencies**: `adb`,
`xmllint` (optional but recommended for formatting) **Usage**:
`scripts/adb-uihierarchy [--compressed] [-o FILE] [OUTPUT_FILE]` **Raw
Command**:

```bash
timeout 10s adb exec-out uiautomator dump /dev/stdout
# (Fallback: uiautomator dump --compressed /dev/stdout; piped to xmllint --format -)
```

### `scripts/adb-currentfocus`

**Purpose**: Display the package name, activity, or UI toolkit of the
application that currently has focus. **Dependencies**: `adb`, `uv` **Usage**:
`scripts/adb-currentfocus [OPTIONS]` **Options**: `-p, --packagename`,
`-a, --activity`, `-t, --toolkit`, `-d, --details`, `-j, --json`. **Raw
Commands**:

```bash
# Focused package
adb exec-out dumpsys window displays | grep mCurrentFocus | grep -oE '{.*?}' | awk -F '[{} ]+' '{ print $4 }' | awk -F '/' '{ print $1 }'

# Focused activity
adb exec-out dumpsys window displays | grep mCurrentFocus | grep -oE '{.*?}' | awk -F '[{} ]+' '{ print $4 }'
```

## Package Operations

### `scripts/packagename`

**Purpose**: Unified package management tool. **Dependencies**: `adb` **Usage**:
`scripts/packagename COMMAND PACKAGE` **Commands**: `launch`, `force-stop`,
`uninstall`, `clear-cache`, `dumpsys` (manifest components), `services`
(active/running), `tiles`, `jobscheduler`, `logcat`, `permissions`, `version`,
`pull`. **Raw Commands**:

```bash
# launch
adb exec-out monkey --pct-syskeys 0 -p PACKAGE -c android.intent.category.LAUNCHER 1

# force-stop
adb exec-out am force-stop PACKAGE

# clear-cache
adb exec-out pm clear PACKAGE

# active/running services (use 'dumpsys package PACKAGE' for manifest declarations)
adb exec-out dumpsys activity service PACKAGE

# uninstall
adb uninstall PACKAGE
```

### `scripts/adb-packages`

**Purpose**: List installed packages on the connected device. **Dependencies**:
`adb` **Usage**: `scripts/adb-packages [OPTIONS]` **Raw Command**:

```bash
adb exec-out pm list packages -3 | cut -b 9- | sort
```

## Raw ADB Commands

Instead of using wrapper scripts, you should use raw ADB commands for simple
one-shot operations. The commands below encode the non-obvious flags and
parsing; there are deliberately no wrapper scripts for them.

### Device & Input

- **List connected device serials** (for `ANDROID_SERIAL`):

  ```bash
  adb devices -l | tail +2 | awk 'length { print $1 }'
  ```

- **Get the device API level:** `adb exec-out getprop ro.build.version.sdk`

- **Wake up / sleep the device:**

  ```bash
  adb exec-out input keyevent KEYCODE_WAKEUP
  adb exec-out input keyevent KEYCODE_SLEEP
  ```

- **Show/hide visual feedback for taps:**

  ```bash
  adb exec-out settings put system show_touches 1   # on
  adb exec-out settings put system show_touches 0   # off
  ```

- **Open a deeplink with a VIEW intent** (use `packagename view PACKAGE URL` to
  target a specific package):

  ```bash
  adb exec-out am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d "https://example.com/deeplink"
  ```

- **Mirror the screen** (interactive; requires scrcpy): `scrcpy --always-on-top`

### Logging

- **Stream logcat filtered by tag:**

  ```bash
  adb logcat -v time "*:S MYTAG"
  ```

### Common System Dumpsys

- **Account information:** `adb exec-out dumpsys account`

- **Battery stats:** `adb exec-out dumpsys batterystats`

- **Power information:** `adb exec-out dumpsys power`

- **Process exit info:** `adb exec-out dumpsys activity exit-info`

- **Battery state simulation:**

  - Unplug charger: `adb exec-out dumpsys battery unplug`
  - Reset charging state: `adb exec-out dumpsys battery reset`

- **Health Tracking GmsModule version (Wear OS):**

  ```bash
  adb exec-out dumpsys activity provider com.google.android.gms.chimera.container.GmsModuleProvider | grep com.google.android.gms.health_tracking__wearable
  ```

### Useful Package and Service Names

When dumping specific services (`adb exec-out dumpsys activity service <NAME>`),
these specific packages/components are very useful to know:

- **Wear Health Services (WHS) Main Service:**
  `com.google.android.wearable.healthservices`
- **WHS RecordingService (for tracking exercises/logs):**
  `com.google.android.wearable.healthservices/.background.service.RecordingService`
- **WearableService (Data Layer):** `WearableService` (e.g.
  `adb exec-out dumpsys activity service WearableService`)
- **Standalone ProtoLayout Renderer / Widget Tray Activity:**
  `com.google.android.wearable.protolayout.renderer/com.google.android.clockwork.prototiles.renderer.experimental.WidgetTrayActivity`
  (renderer package `com.google.android.wearable.protolayout.renderer`,
  supporting vertical tray widgets and `GET_WIDGETS` queries)

## System & Dumpsys

### `scripts/adb-battery-stats`

**Purpose**: Display battery-related information and settings. **Dependencies**:
`adb` **Usage**: `scripts/adb-battery-stats` **Raw Command**:

```bash
adb exec-out dumpsys battery
adb exec-out dumpsys settings | awk -v _match="match" '$2 ~ "name:(" _match ")"'
```

### `scripts/adb-wear-pair`

**Purpose**: Headlessly pair a running Android phone emulator with a Wear OS
watch emulator over TCP port `5601`, or query current pairing state
(`--status`). **Dependencies**: `adb`

<!-- generated: ../scripts/adb-wear-pair --help -->

```text
Usage: adb-wear-pair [OPTIONS]

Headlessly pairs a running Android phone emulator with a Wear OS watch emulator
over TCP, bridging the Wearable Data Layer API without requiring the companion
app.

Emulators only (physical phones and watches are not supported). Only the phone
emulator needs a userdebug image with Google Play services (for example,
'google_apis' or 'google_apis_ps16k', not 'google_apis_playstore' or AOSP
'default'); the watch emulator stays unrooted (including signed API 36+ Wear OS
images).

What works:
  Sideloaded phone and watch APKs, Google Play services APIs (Wear Data Layer,
  Location, Maps, FCM), and automated UI/CI tests.

Limitations:
  - Play Store flows (Billing, Integrity, Play-triggered watch installs),
    companion-app UX (OOBE, notification bridging settings, backup/restore),
    real Bluetooth behavior, and root-blocking apps are not supported.
  - The adb forward/reverse bridge is ephemeral; re-run this script if adb
    restarts or either emulator reboots.

By default, the script auto-detects one connected phone emulator and one
connected watch emulator. If multiple devices of the same form factor are
connected, specify the serials explicitly.

Options:
  -p, --phone SERIAL  Target phone emulator serial (userdebug + Play services).
  -w, --watch SERIAL  Target Wear OS emulator serial (unrooted is fine).
  --port PORT         TCP port to bridge on the host (default: 5601).
  --status            Display current pairing status instead of pairing.
  -v, --verbose       Include verbose dumpsys output during status checks.
  -h, --help          Display this help message and exit.

Environment:
  ANDROID_PHONE_SERIAL  Serial number of the phone emulator.
  ANDROID_WATCH_SERIAL  Serial number of the watch emulator.
                        Command-line options take precedence when both are set.

Examples:
  adb-wear-pair
  adb-wear-pair --status
  adb-wear-pair -p emulator-5554 -w emulator-5556
```

<!-- /generated -->

**Raw Command**:

```bash
# Query pairing status on an emulator
adb -s SERIAL shell cmd activity broadcast \
  -a com.google.android.gms.wearable.EMULATOR --es operation get-pairing-status

# Refresh emulator TCP connection
adb -s WATCH_SERIAL shell cmd activity broadcast \
  -a com.google.android.gms.wearable.EMULATOR --es operation refresh-emulator-connection
```

## Display & Demo Mode

### `scripts/adb-demo`

**Purpose**: Enable or disable demo mode (clean status bar, 100% battery, 16:20
time, show touches, long screen timeout, DND). **Dependencies**: `adb`
**Usage**: `scripts/adb-demo on|off` **Raw Command**:

```bash
# on
adb exec-out settings put global sysui_demo_allowed 1
adb exec-out am broadcast -a com.android.systemui.demo -e command enter
adb exec-out am broadcast -a com.android.systemui.demo -e command clock -e hhmm 1620
# ... (see script for full list of broadcasts and settings)

# off
adb exec-out am broadcast -a com.android.systemui.demo -e command exit
```

### `scripts/adb-fontscale`

**Purpose**: Get or set the system font scale (presets: `default` = 1.0, `large`
= 1.24, or any numeric value). **Dependencies**: `adb` **Usage**:
`scripts/adb-fontscale get`, `scripts/adb-fontscale set default|large|NUMBER`
**Raw Command**:

```bash
adb exec-out settings get system font_scale
adb exec-out settings put system font_scale 1.24
```

### `scripts/adb-theme`

**Purpose**: Get or set system theme customization (e.g., 'lemongrass', 'none').
**Requirements**: Wear OS device, API Level 36+ (Android 16) recommended.
**Dependencies**: `adb`, `jq` **Usage**: `scripts/adb-theme [get|set THEME]`
**Raw Command**:

```bash
# Get current theme
adb exec-out settings get secure theme_customization_overlay_packages | jq .

# Set theme (example)
adb exec-out settings put secure theme_customization_overlay_packages '{"android.theme.customization.theme_style":"EXPRESSIVE",...}'
```

### `scripts/adb-settings-theme`

**Purpose**: Open system theme settings (requires root/debuggable build).
**Dependencies**: `adb` **Usage**: `scripts/adb-settings-theme` **Raw Command**:

```bash
adb exec-out am start -a com.google.android.clockwork.sysui.ACTION_SYSTEM_THEME_SETTINGS
```

<!-- markdownlint-restore MD013 -->
