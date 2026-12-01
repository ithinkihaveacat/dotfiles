# Change Sets

Read this when writing JSON for `taskgo apply`, troubleshooting `taskgo edit`,
or calling the MCP write tools (`create`, `apply_changes`, `edit_file`).
Everyday CLI work needs only `create`, `update`, and `edit`.

A **change set** is a list of operations applied in order—all succeed, or
nothing is written. `taskgo apply CHANGES.json` runs one on the local working
tree without committing; `taskgo edit` is a single-operation `edit_file` change
set.

```json
{"changes": [
  {"op": "create", "kind": "task", "project": "my-project", "ref": "a",
   "fields": {"blocked_by": ["TASK-3A91F"]},
   "sections": {"title": "Add a cache", "Goal": "Sub-10ms reads."}},
  {"op": "set", "record": "TASK-3A91F", "field": "status", "value": "done",
   "expected": "in-progress"},
  {"op": "replace_section", "record": "TASK-3A91F", "section": "Outcome",
   "text": "Met.", "expected_hash": null}
]}
```

## Operations

| `op`              | Keys                                                                                    | Precondition                                   |
| ----------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `create`          | `kind` (`task`, `decision`, `project`), `project`, `ref`, `slug`, `fields`?, `sections` | None; IDs/numbers allocated                    |
| `set`             | `record`, `field`, `value`, `expected`?                                                 | `expected`, if given                           |
| `add`, `remove`   | `record`, `field`, `values`                                                             | None (repeats/absences are no-ops)             |
| `replace_section` | `record`, `section`, `text`, `expected_hash`                                            | Section hash matches (or `null` if absent)     |
| `write_file`      | `path`, `content`, `expected_blob`?, `executable`?                                      | File is new, or matches Git blob SHA           |
| `delete_file`     | `path`, `expected_blob`                                                                 | File matches Git blob SHA                      |
| `edit_file`       | `path`, `old_string`, `new_string`, `replace_all`?, `expected_blob`?                    | `old_string` matches; `expected_blob` if given |

## Operation Rules

- **Creating a project (`create` with `kind: "project"`):** Creates
  `<project>/README.md` and `STATUS.md` (takes `sections: {"title": ...}`,
  optional `fields: {"skills": [...]}`; no `ref` or `slug`). Put this first in
  the change set before any `write_file`, `edit_file`, or task creation in that
  project.
- **Referring to records:** Pass a task ID, decision path,
  `<project>/STATUS.md`, or `$ref` for a record created earlier in the same
  change set (`$ref` also works in `blocked_by` and `supersedes`).
- **Fields (`set`, `add`, `remove`):** `set` updates task `status`, `due`,
  `stale_after`, or `title`, and decision `status` (`null` clears optional
  fields). `add`/`remove` update set fields listed in `taskgo schema`.
  `conversations` entries must be `<agent>://<id>` URIs.
- **Sections (`replace_section`):** Targets any task section except `title`, or
  `STATUS.md` `Summary`/`Next`. Get `expected_hash` from `get_task` or
  `get_project_status` (`null` if absent). Pass `text: null` to delete an
  optional section.
  - Send the **body text only** (a leading own heading/label is stripped with a
    note).
  - Never include `##` subheadings or text that adds/removes another section—use
    `###` instead.
  - Use the updated hashes in the response's `sections` list for any follow-up
    call.
- **Assets (`write_file`, `delete_file`):** Allowed for any UTF-8 file ≤256 KiB
  inside an existing project *outside* `tasks/`, `decisions/`, and `STATUS.md`
  (no `.git*`, `..`, or symlinks; `delete_file` cannot delete `README.md`). Omit
  `expected_blob` for new files; pass the current blob SHA to overwrite.
  Markdown files are formatted on write, so read the returned `blob` SHA for
  later edits. Set `executable: true|false` to change mode (`100755`/`100644`).
- **Exact edits (`edit_file`):** Works on both project assets and controlled
  records (tasks, decisions, and `STATUS.md` outside its generated block), up to
  256 KiB. `old_string` must match verbatim once (unless `replace_all: true`);
  CRLF files fall back to CRLF matching if bare `\n` misses.
  - Records must stay valid (frontmatter parses, task keeps `id` and valid
    `status`, no duplicate sections, valid `blocked_by`/`supersedes`).
  - Records are formatted once the whole set finishes. If formatting rewraps
    your edit, the response sets `reformatted: true` and returns the new `text`
    (or `text_omitted: true` if >1 KiB)—quote that returned text on any later
    edit.

## Validation, Side Effects, and Refusals

Preconditions run step-by-step against the state left by earlier changes in the
set. After all changes apply, whole-set validation checks:

- Every added blocker or superseded decision exists, with no cycles.
- Task IDs remain unique.
- Any `done` task (or edited `done` Outcome) has a non-empty `Outcome`.

Finally, `STATUS.md` is regenerated for every touched project and any project
with a task blocked by a changed task.

If anything fails, **nothing is written** and the refusal names the change and
kind: `invalid` (malformed/disallowed), `precondition` (stale value, hash, or
blob, with a closest-line diff for `edit_file` misses), or `validation` (breaks
a whole-set rule). To inspect hashes offline, run
`taskgo status TASK_ID --json`, `taskgo handoff PROJECT|TASK_ID --json`, or
`taskgo mcp --stdio --no-fetch`.
