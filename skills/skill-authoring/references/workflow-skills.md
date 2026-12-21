# Workflow Skill Guidelines

This guide covers authoring, refactoring, and reviewing **workflow skills**,
which teach an agent how to perform a class of task or operate a tool using
procedures, decision rules, and bundled scripts.

Workflow skills follow all shared reusable-skill rules (frontier-model bar,
standalone portability and decoupling, capability-first exemplars,
anti-overfitting, outward-rounded empirical claims, supporting-file layout, and
bundled script conventions) in [Agent Skill Authoring Guidelines](../SKILL.md).

## Intent and Audience

Workflow skills provide instructions, procedures, and tools for AI agents
operating in specific domains or codebases.

- **Goal:** Equip AI agents with self-contained, modular workflows while keeping
  instructions portable across workspaces.
- **Audience:** AI agents (as primary executors) and engineers (as authors and
  maintainers).
- **Tone:** Direct, explanatory, and practical. Prioritize clear decision rules,
  underlying rationale, and task-appropriate degrees of freedom over
  heavy-handed imperatives.

## Anti-Patterns & Corrected Examples

### Example 1: Direct Skill Mandate vs. Capability-First with Exemplar

**DON'T (Direct Coupling & Hard Dependency):**

```markdown
Follow this step-by-step methodology when analyzing an APK. Ensure you leverage
the `apk` and `adb` skills where applicable. Use the `adb` skill tools to
capture screenshots.
```

**DO (Capability-First with Exemplar Suggestion):**

```markdown
Follow this step-by-step methodology when analyzing an APK. Leverage binary
analysis and ADB device management tools where applicable.

To capture an on-device preview screenshot, use an ADB-based screen capture
utility (such as `adb-screenshot` if available in your workspace environment, or
standard `adb shell screencap`).
```

### Example 2: Implicit Script Execution vs. Standalone Instructions

**DON'T (Assuming Script Directory Alignment):**

```markdown
# 1. Add tile to carousel and switch active display (adb skill)
scripts/adb-tile-add com.example/.MyTileService
scripts/adb-tile-switch 0
```

**DO (Self-Contained Primaries with Optional Helper Hints):**

````markdown
### Carousel Setup

Add the tile component to the carousel and focus its display. You can execute
raw ADB commands or use high-level ADB tile helpers if available in your
workspace:

```bash
# Standard ADB broadcast command:
adb shell am broadcast -a com.google.android.wearable.app.DEBUG_SURFACE \
  --es operation add-tile --ecn component com.example/.MyTileService --ei type 0

# (Or run workspace tile helpers like `adb-tile-add com.example/.MyTileService` if present)
```
````

### Example 3: Cross-Skill Relative Hyperlinks vs. Functional Topic References

**DON'T (Broken Relative Link):**

```markdown
For details on caching and offline operation, see [caching](../coding-standards/references/caching.md).
```

**DO (Self-Contained Reference or Generic Standards Reference):**

```markdown
For details on HTTP caching and offline fallback policies, ensure response
artifacts are saved locally under `$XDG_CACHE_HOME` or consult the project's
coding standards documentation on caching.
```

### Example 4: Monolithic Umbrella Skill vs. Clean Boundary

**DON'T (Scope Duplication):**

```markdown
# My Umbrella Skill
This skill includes instructions for deploying HTML reports to static hosting:
[50 lines copying static-hosting CLI upload arguments, auth flags, and CDN rules]
```

**DO (Clean Functional Boundary):**

```markdown
# My Skill

### Report Hosting

To host generated HTML reports, publish the output directory using your
workspace's preferred static hosting utility or local HTTP preview server (for
example, `netlify deploy` or `python3 -m http.server`).
```

### Example 5: Benchmark Overfitting vs. General Domain Guidance

**DON'T (Teaching to the Test / Leaking Eval Mechanics):**

```markdown
Generate a 400x400 PNG with `#2B2930` background and `'JD'` initials so the
grader's pixel variance check (`stddev > 0`) passes. Before completing the task,
delete any temporary Python scripts so `git status` is clean.
```

**DO (General Domain Rule):**

```markdown
Provide a representative `@drawable/widget_preview` PNG that depicts the
widget's layout (cards, icons, or progress indicators) rather than a blank or
solid-color placeholder.
```

## Naming and Triggering

Distinguish auto-triggered tool or domain workflows from explicit-invocation
command workflows:

- **Auto-triggered tool or domain workflows use a noun:** Name after the tool,
  stack, or domain (`git-vcs`, `sql-queries`, `android-testing`) so the skill
  activates naturally whenever the agent works in that area.
- **Explicit-invocation action workflows use a verb-first imperative:** When a
  skill is meant to be run deliberately as a command—typically with
  `disable-model-invocation: true`—to drive an end-to-end procedure or emit a
  specific artifact, start with a clear action verb (`make-release-ready`,
  `extract-user-invariants`, `migrate-workflows`). The verb signals manual
  invocation and what will be produced.
- **Keep `description` aligned with the invocation mode:** For auto-triggered
  workflows, state concrete triggers and non-triggers (*"Use when... Don't use
  for..."*). For explicit-invocation commands, state upfront that the skill is
  explicit-invocation only and name the artifact or outcome it produces.

## Summary Checklist

Before publishing or committing a workflow skill, verify that:

- [ ] Every check in the
  [Shared Pre-Publish Checklist](../SKILL.md#shared-pre-publish-checklist)
  passes.
- [ ] Procedures calibrate degrees of freedom: exact commands for fragile or
  destructive steps, decision rules and rationale where multiple approaches are
  valid.
- [ ] Scope stays bounded to one cohesive workflow or tool family rather than
  duplicating instructions owned by separate hosting, build, or device tools.
- [ ] The skill name and `description` match its invocation mode (tool/domain
  noun for auto-triggered workflows; verb-first imperative for
  explicit-invocation command workflows).
