# `PinboardMirror.tla` — Formal Model of `pinboard` Mirror Sync

TLA+ model of `catch_up()`, `commit_change()`, `run_sync()`, and
`patch_mirror()` in [`scripts/pinboard`](../scripts/pinboard), checked with
[`everystate`](https://github.com/mattzcarey/everystate) (no Java required).

## Run

```sh
cd skills/pinboard/references
npx everystate -workers auto PinboardMirror.tla                                              # expects exit 0
npx everystate -workers auto -config PinboardMirrorBrokenWatermark.cfg PinboardMirror.tla    # expects exit 12
npx everystate -workers auto -config PinboardMirrorBrokenCommitReset.cfg PinboardMirror.tla  # expects exit 12
```

## Action-to-Code Mapping

| TLA+ Action                        | Code (`scripts/pinboard`)                                                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `PinboardExternalChange(u)`        | External bookmark change on Pinboard advancing `update_time`                                                      |
| `OtherClonePatch(u)`               | Another clone pushing a mirror patch commit to `origin/main`                                                      |
| `SyncSkip`                         | `run_sync()` + `catch_up()` taking the `known == update_time` fast path                                           |
| `SyncFull(pushOk)`                 | `run_sync()` + `catch_up()` fetching `posts/all`, committing (`retry=False`), and saving `LocalState.update_time` |
| `WritePatch(u, mutatePb, push1Ok)` | `run_add()` / `run_update()` -> `patch_mirror()` -> `commit_change(retry=True)`                                   |

## Bounds & Scope

- **Bounds:** `Urls = {"u1", "u2"}`, `MaxTime = 3`, `MaxCommits = 5`.
- **Verified invariants:** `TypeOK`, `NoSilentStaleSkip`, and
  `NoSilentDropOnReset`.
- **Omissions:** `guard_deletions` refusals, `NetworkError` ambiguity in
  `run_add`/`run_update`/`run_delete`, and dirty working-tree recovery.
