# `TaskgoMcp.tla` — Formal Model of `taskgo-mcp` Writes

TLA+ model of `McpReader` and `McpServer.write()` in
[`scripts/taskgo-mcp`](../scripts/taskgo-mcp), checked with
[`everystate`](https://github.com/mattzcarey/everystate) (no Java required).

## Run

```sh
cd skills/taskgo/references
npx everystate -workers auto TaskgoMcp.tla                                           # expects exit 0
npx everystate -workers auto -config TaskgoMcpBrokenRetryFetch.cfg TaskgoMcp.tla     # expects exit 12
npx everystate -workers auto -config TaskgoMcpBrokenMultiServer.cfg TaskgoMcp.tla    # expects exit 12
```

## Action-to-Code Mapping

| TLA+ Action                                            | Code (`scripts/taskgo-mcp`)                                                               |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| `BeginWrite`, `BeginWriteFetchFail`                    | `McpServer.write()` initial `resolve()` + `replay()`                                      |
| `Commit`                                               | `McpReader.commit()` + recording candidate in `self.requests[rid]`                        |
| `PushOk`                                               | `McpReader.push()` succeeding + `McpReader.pushed()`                                      |
| `PushTimeoutLanded`                                    | `McpReader.push()` timing out after the remote accepted the commit + `McpReader.forget()` |
| `PushRefused`                                          | `McpReader.push()` rejected (non-fast-forward or transient error) + `McpReader.forget()`  |
| `AfterPushRefusedFetchOk`, `AfterPushRefusedFetchFail` | Post-refusal `resolve(fetch=True)` + `replay(new_head, mine=mine)`                        |
| `ExternalPush`, `ExternalReplicaPush`                  | Concurrent CLI pusher or second `taskgo-mcp` instance pushing to remote                   |
| `TickTTL`, `EvictRequest`, `ServerRestart`             | `fetch_ttl` expiry, `self.requests` eviction, and process restart                         |

## Bounds & Scope

- **Bounds:** `Rids = {"r1"}`, `Digests = {"d1", "d2"}`, `MaxCid = 4`,
  `MaxAttempts = 2`, `ScanLimit = 10`, `MultiServer = TRUE` (481,445 states
  generated, 85,265 distinct states, depth 20).
- **Verified invariants:** `TypeOK`, `TrackingHeadOnRemote`,
  `AtMostOneCommitPerRid`, `DigestConsistency`, and
  `NoFalseNothingWrittenWhenKnown`.
- **Omissions:** `--local` working-tree `move()`, `ChangeSet` semantic
  conflicts, and retries arriving after `> MCP_REQUEST_SCAN` (200) commits plus
  a restart.
