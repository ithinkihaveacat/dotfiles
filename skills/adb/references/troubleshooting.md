# Troubleshooting

<!-- markdownlint-disable MD013 -->

## Contents

- [ADB Connection Issues](#adb-connection-issues)
- [Targeting Specific Devices](#targeting-specific-devices)
- [Missing Dependencies](#missing-dependencies)
- [Wear OS Specifics](#wear-os-specifics)
- [Common Errors](#common-errors)

## ADB Connection Issues

### No Device Found

**Symptom**: `error: no device connected` or `List of devices attached` is
empty. **Solution**:

1. Check USB connection.
1. Ensure "USB Debugging" is enabled in Developer Options on the device.
1. Run `adb devices`.
1. If unauthorized, check device screen for the "Allow USB debugging?" prompt.

### Unauthorized

**Symptom**:
`device unauthorized. Please check the confirmation dialog on your device.`
**Solution**:

1. Unlock the device.
1. Check for the RSA key fingerprint prompt.
1. Tap "Allow".
1. Run `adb devices` again to verify state changes from `unauthorized` to
   `device`.

### Offline

**Symptom**: Device status is `offline`. **Solution**:

1. Reconnect USB cable, or restart ADB for local USB/AVDs
   (`adb kill-server && adb start-server`).
1. Reboot device if persistent.

> [!CAUTION] **Forwarded TCP Bridges (`localhost:<port>`)**: Do not run
> `adb disconnect localhost:<port>` or `adb kill-server` on dynamic TCP tunnels;
> disconnecting can close the local listener (`Connection refused` on
> reconnect). Check the listener first (`ss -tlnp` or
> `lsof -iTCP:<port> -sTCP:LISTEN`).

## Targeting Specific Devices

### Multiple Devices Connected

**Symptom**: `error: more than one device/emulator` **Solution**: Use the
`-s SERIAL` or `--serial SERIAL` before other script arguments to select the
target device. These options override the `ANDROID_SERIAL` environment variable,
which remains supported for inherited device selection.

1. List devices:

   ```bash
   adb devices -l
   ```

   Output example:

   ```text
   List of devices attached
   emulator-5554          device product:sdk_gphone_x86_64 model:sdk_gphone_x86_64 device:generic_x86_64
   1A2B3C4D               device product:pixel_6 model:Pixel_6 device:oriole
   ```

1. Select a device with the flag or environment variable:

   ```bash
   scripts/adb-screenshot -s 1A2B3C4D

   # Or select the device through the environment
   ANDROID_SERIAL=1A2B3C4D scripts/adb-screenshot
   ```

## Missing Dependencies

### `magick` not found

**Context**: `adb-screenshot` requires ImageMagick for processing Wear OS
screenshots. **Solution**:

- macOS: `brew install imagemagick`
- Debian/Ubuntu: `sudo apt-get install imagemagick`

## Wear OS Specifics

### Debug Broadcasts Not Working

**Symptom**: `adb-tile-add` or `adb-tile-switch` does nothing. **Cause**: The
system image might be a "User" build (production) which sometimes disables debug
broadcasts, or Developer Options are not fully enabled. **Solution**:

1. Ensure Developer Options are enabled on the watch.
1. Some features require "wear-user-debug" or emulator images.

### Square vs Round Screenshots

**Context**: `adb-screenshot` attempts to auto-detect square displays and apply
a circular mask.

**Override**: If masking is incorrect, use the raw command:

```bash
adb exec-out "screencap -p" > raw_screenshot.png
```

### Wear OS Emulator Pairing (`adb-wear-pair`)

**Symptom**: Pairing fails immediately or drops after restarting `adb` or
rebooting an emulator. **Cause**:

- `adb-wear-pair` only supports **emulators** (not physical phones or watches).
- The phone emulator must be a `userdebug` image with Google Play services
  (`google_apis` or `google_apis_ps16k`), not `google_apis_playstore` (`user`
  build) or AOSP `default` (missing `com.google.android.gms`). The watch
  emulator stays unrooted (including signed API 36+ Wear OS images).
- The `adb forward` / `adb reverse` TCP bridge on port `5601` is ephemeral and
  disappears if `adb` restarts or either emulator reboots.

**Solution**: Re-run `adb-wear-pair` after any `adb` restart or emulator reboot,
and verify both sides report `Paired, Connected` with `adb-wear-pair --status`.

## Common Errors

### `command not found`

**Cause**: The script is not executable or not in the expected path.
**Solution**:

- Ensure you are running from the skill root: `scripts/script-name`.
- Check `ls -l scripts/` to verify the script exists and is executable.

### `Permission denied`

**Cause**: Missing executable permission. **Solution**:

- `chmod +x scripts/script-name`.

<!-- markdownlint-restore MD013 -->
