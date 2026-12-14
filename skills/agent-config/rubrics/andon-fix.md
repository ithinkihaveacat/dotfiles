# Andon Fix Review

You are reviewing working-tree changes in `{{repo}}` to verify that they resolve
Andon alert `{{alert_id}}`.

## Inspection Steps

1. Read the full alert record (read-only):
   - `andon show {{alert_id}}`
1. Inspect the working tree and diffs in `{{repo}}`:
   - `git -C "{{repo}}" status --short`
   - `git -C "{{repo}}" diff`
   - `git -C "{{repo}}" diff --cached`
1. Read any untracked files shown by `git status --short` and the full
   surrounding context around modified files. Do not edit any files.

## Review Checklist

1. **Root cause addressed:** The diff fixes the underlying defect in the named
   skill, rule, script, or tool rather than patching around a symptom.
1. **Accuracy and completeness:** Instructions, flags, paths, tests, or
   completions affected by the change are consistent and accurate.
1. **No regressions or stray edits:** Changes are scoped to the alert and do not
   introduce obvious bugs or unintended modifications.
1. **Honest verdict:** Record `fail` with concrete `--blocker` items (with
   `file:line` evidence) if anything material is missing, broken, or unverified.
