---
name: jetpack
description: >-
  Looks up AndroidX, Jetpack, Google Maven (Play Services, Play Billing, ML Kit,
  Firebase), and Maven Central library versions, Maven coordinates (classes and
  Kotlin top-level/extension functions), dependencies, published source code
  (-sources.jar), and Javadoc HTML (-javadoc.jar). Use when checking Android or
  JVM library versions, finding coordinates, or inspecting library source or
  Javadoc. Do not use for general Android tutorials or platform APIs where no
  Maven lookup is needed.
compatibility: >-
  Requires curl, xmllint (libxml2-utils), jar (JDK), jq, perl. Needs network
  access to dl.google.com, repo1.maven.org, and androidx.dev, or a warmed cache
  with AGENT_OFFLINE=1.
---

# Jetpack Library Utilities

Use `jetpack` and `jetpack-samples` (on `$PATH`, or under
`<skill-dir>/scripts/`) to look up live AndroidX, Google Maven, and Maven
Central versions, coordinates, dependencies, source code, and Javadoc HTML.

Run `jetpack --help` for full options. If `--help` is blocked, search
[Command Index](references/command-index.md) with `grep`.

## Core Rules

- **Never answer from memory when a lookup fails:** A nonzero exit means the
  answer is unverified. Report the failure and error message (and check
  [Troubleshooting](references/troubleshooting.md)) instead of guessing a
  version or coordinate.
- **Query the script, not raw `$JETPACK_CACHE_DIR`:** The cache holds raw
  upstream data; reading it directly with `jq`/`unzip`/`grep` skips version-type
  filtering, `ktlfns` matching, and Kotlin Multiplatform source detection.
- **Offline mode (`AGENT_OFFLINE=1`):** Every online run warms
  `${JETPACK_CACHE_DIR:-${XDG_CACHE_HOME:-$HOME/.cache}/jetpack}`. Pass
  `AGENT_OFFLINE=1` when offline (use `jetpack doctor` if you want to check
  cache health). Offline answers print their age on `stderr` (e.g.
  `(cached 3 days ago)`)—pass that age on rather than presenting cached versions
  as current. In read-only sandboxes, `version`/`list`/`resolve`/`search` need
  no writable disk, while `source`/`javadoc`/`inspect` extract JARs and need
  `--output DIR`.

## Commands at a Glance

- **`jetpack inspect SYMBOL|GROUP:ARTIFACT [VERSION]`** — Resolves a class or
  Kotlin function (including `Outer.Inner`/`Outer$Inner` and short names) and
  extracts `-sources.jar`, falling back automatically to `-javadoc.jar` when no
  sources exist.
- **`jetpack version GROUP:ARTIFACT [TYPE]`** — Gets the latest matching version
  (`ALPHA`, `BETA`, `RC`, `STABLE`, `LATEST`, `SNAPSHOT`) or pinned version.
- **`jetpack list versions GROUP:ARTIFACT`** — Lists all published versions.
- **`jetpack list dependencies GROUP:ARTIFACT [VERSION]`** — Lists direct Maven
  dependencies.
- **`jetpack resolve SYMBOL`** — Maps a class or indexed Kotlin top-level,
  Compose, or extension function to its Google Maven coordinate.
- **`jetpack search [--force] QUERY`** — Searches the cached Google Maven index
  by package, artifact, class, or Kotlin function name.
- **`jetpack source [--find PATTERN] [-o DIR] GROUP:ARTIFACT [VERSION]`** —
  Downloads and extracts `-sources.jar` (falls back to scanning `.kt`/`.java`
  declarations if filenames do not match).
- **`jetpack javadoc [--find PATTERN] [-o DIR] GROUP:ARTIFACT [VERSION]`** —
  Extracts `-javadoc.jar` HTML for closed-source SDKs (`--find` prints HTML to
  `stdout` if `≤ 64 KiB`, else prints the extracted path).
- **`jetpack doctor`** — Checks dependencies, offline mode, and cache state
  (read-only; exits nonzero if anything needs attention).
- **`jetpack-samples GROUP:ARTIFACT [VERSION] [--output DIR]`** — Downloads AOSP
  reference samples and integration tests (resolves the release commit SHA when
  a version or tier is given; defaults to `androidx-main`).

## Non-Obvious Behavior

- **Google Maven vs. Maven Central:** `resolve` and `search` only query the
  cached Google Maven index. Coordinate commands (`version`, `list`, `source`,
  `javadoc`, `inspect GROUP:ARTIFACT`) query Google Maven first and fall back to
  Maven Central on HTTP 404 (never for `SNAPSHOT` or numeric build IDs). Pass
  `GROUP:ARTIFACT` directly for Maven Central libraries.
- **Pinned snapshots:** Pass a specific `androidx.dev` numeric Build ID (for
  example, `14710011`) instead of floating `SNAPSHOT` for reproducible lookups.
- **Kotlin Multiplatform:** `source` and `inspect` automatically fetch
  platform-specific sources (`-android`, `-desktop`) when declared in the POM.

## Reference Material

- [Command Index](references/command-index.md) — Auto-generated `--help` for
  `jetpack` and `jetpack-samples` (search with `grep` if `--help` is blocked).
- [Troubleshooting](references/troubleshooting.md) — Network errors, missing
  dependencies, and search failures.
