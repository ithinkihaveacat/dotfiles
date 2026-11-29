---------------------------- MODULE TaskgoMcp ----------------------------
(*
  TLA+ model of taskgo-mcp's optimistic-concurrency Git write, idempotent retry,
  push-timeout ambiguity, stale/negative fetch cache, and restart-recovery protocol
  (skills/taskgo/scripts/taskgo-mcp: McpReader + McpServer.write).

  Constants:
    Rids            - finite set of client request_ids (e.g. {"r1"})
    Digests         - finite set of payload digests (e.g. {"d1", "d2"})
    MaxCid          - max commit IDs to allocate (bounds state space)
    MaxAttempts     - MCP_WRITE_ATTEMPTS (e.g. 2)
    ScanLimit       - MCP_REQUEST_SCAN (how many commits behind head find_request scans)
    MultiServer     - TRUE if another replica/writer can land a commit with a client rid
    FixRetryFetch   - TRUE = check trackingHead & report "unknown" on retry fetch fail;
                      FALSE = pre-fix bug ("nothing was written")
    FixMultiServer  - TRUE = check find_request after push-refusal and record in candidates;
                      FALSE = pre-fix (only checks local candidates)
*)
EXTENDS Sequences, FiniteSets, Naturals

CONSTANTS Rids, Digests, MaxCid, MaxAttempts, ScanLimit, MultiServer, FixRetryFetch, FixMultiServer

None == "NONE"

VARIABLES
  \* --- Remote Git branch ---
  remote,         \* Seq of commit IDs (remote[1] = 0 is root, remote[Len(remote)] is remote head)
  nextCid,        \* Next commit ID to allocate (1..MaxCid+1)
  commitRid,      \* Function [0..MaxCid -> Rids \cup {"EXT", None}]
  commitDigest,   \* Function [0..MaxCid -> Digests \cup {"EXT", None}]
  commitParent,   \* Function [0..MaxCid -> 0..MaxCid]

  \* --- McpReader local state ---
  trackingHead,   \* Commit ID at refs/remotes/origin/main
  fetchedAt,      \* "none" | "fresh" | "stale"
  failedAt,       \* "none" | "recent"

  \* --- McpServer in-memory state ---
  requests,       \* [r \in Rids -> [present, digest, candidates]]
  wpc,            \* "idle" | "resolved" | "committed" | "push_refused"
  wRid,           \* Active write's request_id (or None)
  wDigest,        \* Active write's digest (or None)
  wHead,          \* Active write's local `head` commit ID
  wFetched,       \* Active write's local `fetched` boolean
  wPushes,        \* Active write's `pushes` count
  wBudget,        \* Active write's `budget`
  wSha,           \* Commit ID just created by reader.commit()
  wMine,          \* Set of commit IDs built in this write() call

  \* --- Ghost/oracle state for checking return-value promises ---
  lastOutcome     \* [kind: "none"|"landed"|"replayed"|"nothing_written"|"unknown"|"reused",
                  \*  rid, digest, sha, knownLocally, alreadyOnRemote]

vars == <<
  remote, nextCid, commitRid, commitDigest, commitParent,
  trackingHead, fetchedAt, failedAt,
  requests, wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine,
  lastOutcome
>>

\* --- Helpers ---

RemoteHead == remote[Len(remote)]

RemoteIndex(c) ==
  IF \E i \in 1..Len(remote) : remote[i] = c
  THEN CHOOSE i \in 1..Len(remote) : remote[i] = c
  ELSE 0

IsAncestor(sha, head) ==
  LET iSha == RemoteIndex(sha)
      iHead == RemoteIndex(head)
  IN iSha > 0 /\ iHead > 0 /\ iSha <= iHead

FindRequestIdx(head, rid) ==
  LET iHead == RemoteIndex(head)
      lo == IF iHead > ScanLimit THEN iHead - ScanLimit + 1 ELSE 1
      matches == { i \in lo..iHead : commitRid[remote[i]] = rid }
  IN IF matches = {} THEN 0
     ELSE CHOOSE m \in matches : \A k \in matches : m >= k

Cached == fetchedAt /= "none"

\* Record return value together with whether rid was already on remote at return time
Return(kind, rid, digest, sha, known) ==
  lastOutcome' = [
    kind            |-> kind,
    rid             |-> rid,
    digest          |-> digest,
    sha             |-> sha,
    knownLocally    |-> known,
    alreadyOnRemote |-> (\E i \in 1..Len(remote) : commitRid[remote[i]] = rid)
  ]
Fresh  == fetchedAt = "fresh"

ClearWrite ==
  /\ wpc' = "idle"
  /\ wRid' = None
  /\ wDigest' = None
  /\ wHead' = 0
  /\ wFetched' = FALSE
  /\ wPushes' = 0
  /\ wBudget' = 0
  /\ wSha' = 0
  /\ wMine' = {}

\* --- Initial state ---

Init ==
  /\ remote = <<0>>
  /\ nextCid = 1
  /\ commitRid = [c \in 0..MaxCid |-> None]
  /\ commitDigest = [c \in 0..MaxCid |-> None]
  /\ commitParent = [c \in 0..MaxCid |-> 0]
  /\ trackingHead = 0
  /\ fetchedAt = "none"
  /\ failedAt = "none"
  /\ requests = [r \in Rids |-> [present |-> FALSE, digest |-> None, candidates |-> {}]]
  /\ wpc = "idle"
  /\ wRid = None
  /\ wDigest = None
  /\ wHead = 0
  /\ wFetched = FALSE
  /\ wPushes = 0
  /\ wBudget = 0
  /\ wSha = 0
  /\ wMine = {}
  /\ lastOutcome = [kind |-> "none", rid |-> None, digest |-> None, sha |-> 0, knownLocally |-> FALSE, alreadyOnRemote |-> FALSE]

\* --- Environment / Fault actions ---

ExternalPush ==
  /\ nextCid <= MaxCid
  /\ LET cid == nextCid
     IN
       /\ remote' = Append(remote, cid)
       /\ nextCid' = nextCid + 1
       /\ commitRid' = [commitRid EXCEPT ![cid] = "EXT"]
       /\ commitDigest' = [commitDigest EXCEPT ![cid] = "EXT"]
       /\ commitParent' = [commitParent EXCEPT ![cid] = RemoteHead]
       /\ UNCHANGED <<trackingHead, fetchedAt, failedAt, requests,
                      wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine,
                      lastOutcome>>

ExternalReplicaPush(r, d) ==
  /\ MultiServer
  /\ r \in Rids
  /\ d \in Digests
  /\ nextCid <= MaxCid
  /\ \A i \in 1..Len(remote) : commitRid[remote[i]] /= r
  /\ LET cid == nextCid
     IN
       /\ remote' = Append(remote, cid)
       /\ nextCid' = nextCid + 1
       /\ commitRid' = [commitRid EXCEPT ![cid] = r]
       /\ commitDigest' = [commitDigest EXCEPT ![cid] = d]
       /\ commitParent' = [commitParent EXCEPT ![cid] = RemoteHead]
       /\ UNCHANGED <<trackingHead, fetchedAt, failedAt, requests,
                      wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine,
                      lastOutcome>>

TickTTL ==
  /\ (fetchedAt = "fresh" \/ failedAt = "recent")
  /\ fetchedAt' = IF fetchedAt = "fresh" THEN "stale" ELSE fetchedAt
  /\ failedAt' = "none"
  /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                 trackingHead, requests,
                 wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine,
                 lastOutcome>>

ServerRestart ==
  /\ (Cached \/ failedAt /= "none" \/ wpc /= "idle" \/ \E r \in Rids : requests[r].present)
  /\ fetchedAt' = "none"
  /\ failedAt' = "none"
  /\ requests' = [r \in Rids |-> [present |-> FALSE, digest |-> None, candidates |-> {}]]
  /\ ClearWrite
  /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                 trackingHead, lastOutcome>>

EvictRequest(r) ==
  /\ wpc = "idle"
  /\ r \in Rids
  /\ requests[r].present
  /\ requests' = [requests EXCEPT ![r] = [present |-> FALSE, digest |-> None, candidates |-> {}]]
  /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                 trackingHead, fetchedAt, failedAt,
                 wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine,
                 lastOutcome>>

\* --- McpServer.write() steps ---

BeginWrite(r, d) ==
  /\ wpc = "idle"
  /\ r \in Rids
  /\ d \in Digests
  /\ LET req == requests[r]
     IN IF req.present /\ req.digest /= d
        THEN /\ Return("reused", r, d, 0, TRUE)
             /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                            trackingHead, fetchedAt, failedAt, requests,
                            wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine>>
        ELSE
          LET wantFetch  == req.present \/ ~Cached
              doFetch    == wantFetch \/ ~Fresh
              head       == IF doFetch THEN RemoteHead ELSE trackingHead
              newTrack   == IF doFetch THEN RemoteHead ELSE trackingHead
              newFetchAt == IF doFetch THEN "fresh" ELSE fetchedAt
              newFailAt  == IF doFetch THEN "none" ELSE failedAt
          IN
            IF req.present
            THEN IF \E c \in req.candidates : IsAncestor(c, head)
                 THEN LET c == CHOOSE c \in req.candidates : IsAncestor(c, head)
                      IN
                        /\ trackingHead' = newTrack
                        /\ fetchedAt' = newFetchAt
                        /\ failedAt' = newFailAt
                        /\ Return("replayed", r, d, c, TRUE)
                        /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                       requests, wpc, wRid, wDigest, wHead, wFetched, wPushes,
                                       wBudget, wSha, wMine>>
                 ELSE LET idx == IF FixMultiServer THEN FindRequestIdx(head, r) ELSE 0
                      IN IF idx > 0
                         THEN LET sha == remote[idx]
                                  recDig == commitDigest[sha]
                              IN IF recDig /= d
                                 THEN /\ trackingHead' = newTrack
                                      /\ fetchedAt' = newFetchAt
                                      /\ failedAt' = newFailAt
                                      /\ Return("reused", r, d, sha, TRUE)
                                      /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                                     requests, wpc, wRid, wDigest, wHead, wFetched, wPushes,
                                                     wBudget, wSha, wMine>>
                                 ELSE /\ trackingHead' = newTrack
                                      /\ fetchedAt' = newFetchAt
                                      /\ failedAt' = newFailAt
                                      /\ requests' = [requests EXCEPT ![r].candidates = @ \cup {sha}]
                                      /\ Return("replayed", r, d, sha, TRUE)
                                      /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                                     wpc, wRid, wDigest, wHead, wFetched, wPushes,
                                                     wBudget, wSha, wMine>>
                         ELSE /\ trackingHead' = newTrack
                              /\ fetchedAt' = newFetchAt
                              /\ failedAt' = newFailAt
                              /\ wpc' = "resolved"
                              /\ wRid' = r
                              /\ wDigest' = d
                              /\ wHead' = head
                              /\ wFetched' = wantFetch
                              /\ wPushes' = 0
                              /\ wBudget' = MaxAttempts + (IF wantFetch THEN 0 ELSE 1)
                              /\ wSha' = 0
                              /\ wMine' = {}
                              /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                             requests, lastOutcome>>
            ELSE LET idx == FindRequestIdx(head, r)
                 IN IF idx > 0
                    THEN LET sha == remote[idx]
                             recDig == commitDigest[sha]
                         IN IF recDig /= d
                            THEN /\ trackingHead' = newTrack
                                 /\ fetchedAt' = newFetchAt
                                 /\ failedAt' = newFailAt
                                 /\ Return("reused", r, d, sha, TRUE)
                                 /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                                requests, wpc, wRid, wDigest, wHead, wFetched, wPushes,
                                                wBudget, wSha, wMine>>
                            ELSE /\ trackingHead' = newTrack
                                 /\ fetchedAt' = newFetchAt
                                 /\ failedAt' = newFailAt
                                 /\ requests' = [requests EXCEPT ![r] = [present |-> TRUE, digest |-> d, candidates |-> {sha}]]
                                 /\ Return("replayed", r, d, sha, TRUE)
                                 /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                                wpc, wRid, wDigest, wHead, wFetched, wPushes,
                                                wBudget, wSha, wMine>>
                    ELSE /\ trackingHead' = newTrack
                         /\ fetchedAt' = newFetchAt
                         /\ failedAt' = newFailAt
                         /\ wpc' = "resolved"
                         /\ wRid' = r
                         /\ wDigest' = d
                         /\ wHead' = head
                         /\ wFetched' = wantFetch
                         /\ wPushes' = 0
                         /\ wBudget' = MaxAttempts + (IF wantFetch THEN 0 ELSE 1)
                         /\ wSha' = 0
                         /\ wMine' = {}
                         /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                        requests, lastOutcome>>

\* BeginWriteFetchFail: initial resolve() fetch fails
BeginWriteFetchFail(r, d) ==
  /\ wpc = "idle"
  /\ r \in Rids
  /\ d \in Digests
  /\ LET req == requests[r]
         wantFetch == req.present \/ ~Cached
         doFetch == wantFetch \/ ~Fresh
         localTrailerIdx == FindRequestIdx(trackingHead, r)
         knownHere == req.present \/ (localTrailerIdx > 0)
     IN
       /\ ~(req.present /\ req.digest /= d)
       /\ doFetch
       /\ failedAt' = "recent"
       /\ IF ~FixRetryFetch
          THEN /\ Return("nothing_written", r, d, 0, knownHere)
               /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                              trackingHead, fetchedAt, requests,
                              wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine>>
          ELSE IF req.present
               THEN IF \E c \in req.candidates : IsAncestor(c, trackingHead)
                    THEN LET c == CHOOSE c \in req.candidates : IsAncestor(c, trackingHead)
                         IN /\ Return("replayed", r, d, c, TRUE)
                            /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                           trackingHead, fetchedAt, requests,
                                           wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine>>
                    ELSE /\ Return("unknown", r, d, 0, TRUE)
                         /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                        trackingHead, fetchedAt, requests,
                                        wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine>>
               ELSE IF localTrailerIdx > 0
                    THEN LET sha == remote[localTrailerIdx]
                             recDig == commitDigest[sha]
                         IN IF recDig /= d
                            THEN /\ Return("reused", r, d, sha, TRUE)
                                 /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                                trackingHead, fetchedAt, requests,
                                                wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine>>
                            ELSE /\ requests' = [requests EXCEPT ![r] = [present |-> TRUE, digest |-> d, candidates |-> {sha}]]
                                 /\ Return("replayed", r, d, sha, TRUE)
                                 /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                                trackingHead, fetchedAt,
                                                wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine>>
                    ELSE /\ Return("nothing_written", r, d, 0, FALSE)
                         /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                                        trackingHead, fetchedAt, requests,
                                        wpc, wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine>>

Commit ==
  /\ wpc = "resolved"
  /\ nextCid <= MaxCid
  /\ LET sha == nextCid
         req == requests[wRid]
         newCands == IF req.present THEN req.candidates \cup {sha} ELSE {sha}
     IN
       /\ nextCid' = nextCid + 1
       /\ commitRid' = [commitRid EXCEPT ![sha] = wRid]
       /\ commitDigest' = [commitDigest EXCEPT ![sha] = wDigest]
       /\ commitParent' = [commitParent EXCEPT ![sha] = wHead]
       /\ requests' = [requests EXCEPT ![wRid] = [present |-> TRUE, digest |-> wDigest, candidates |-> newCands]]
       /\ wSha' = sha
       /\ wPushes' = wPushes + 1
       /\ wMine' = wMine \cup {sha}
       /\ wpc' = "committed"
       /\ UNCHANGED <<remote, trackingHead, fetchedAt, failedAt,
                      wRid, wDigest, wHead, wFetched, wBudget, lastOutcome>>

PushOk ==
  /\ wpc = "committed"
  /\ commitParent[wSha] = RemoteHead
  /\ remote' = Append(remote, wSha)
  /\ trackingHead' = wSha
  /\ fetchedAt' = "fresh"
  /\ Return("landed", wRid, wDigest, wSha, TRUE)
  /\ ClearWrite
  /\ UNCHANGED <<nextCid, commitRid, commitDigest, commitParent, failedAt, requests>>

PushTimeoutLanded ==
  /\ wpc = "committed"
  /\ commitParent[wSha] = RemoteHead
  /\ remote' = Append(remote, wSha)
  /\ fetchedAt' = "none"
  /\ wpc' = "push_refused"
  /\ UNCHANGED <<nextCid, commitRid, commitDigest, commitParent,
                 trackingHead, failedAt, requests,
                 wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine,
                 lastOutcome>>

PushRefused ==
  /\ wpc = "committed"
  /\ fetchedAt' = "none"
  /\ wpc' = "push_refused"
  /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                 trackingHead, failedAt, requests,
                 wRid, wDigest, wHead, wFetched, wPushes, wBudget, wSha, wMine,
                 lastOutcome>>

AfterPushRefusedFetchOk ==
  /\ wpc = "push_refused"
  /\ LET newHead == RemoteHead
         req == requests[wRid]
         trailerIdx == IF FixMultiServer THEN FindRequestIdx(newHead, wRid) ELSE 0
     IN
       /\ trackingHead' = newHead
       /\ fetchedAt' = "fresh"
       /\ failedAt' = "none"
       /\ IF \E c \in req.candidates : IsAncestor(c, newHead)
          THEN LET c == CHOOSE c \in req.candidates : IsAncestor(c, newHead)
               IN /\ Return(IF c \in wMine THEN "landed" ELSE "replayed", wRid, wDigest, c, TRUE)
                  /\ ClearWrite
                  /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent, requests>>
          ELSE IF trailerIdx > 0
               THEN LET sha == remote[trailerIdx]
                        recDig == commitDigest[sha]
                    IN IF recDig /= wDigest
                       THEN /\ Return("reused", wRid, wDigest, sha, TRUE)
                            /\ ClearWrite
                            /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent, requests>>
                       ELSE /\ requests' = [requests EXCEPT ![wRid].candidates = @ \cup {sha}]
                            /\ Return("replayed", wRid, wDigest, sha, TRUE)
                            /\ ClearWrite
                            /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent>>
          ELSE IF newHead = wHead
               THEN /\ Return("nothing_written", wRid, wDigest, 0, TRUE)
                    /\ ClearWrite
                    /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent, requests>>
          ELSE IF wPushes >= wBudget
               THEN /\ Return("nothing_written", wRid, wDigest, 0, TRUE)
                    /\ ClearWrite
                    /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent, requests>>
          ELSE /\ wHead' = newHead
               /\ wFetched' = TRUE
               /\ wpc' = "resolved"
               /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                              requests, wRid, wDigest, wPushes, wBudget, wSha, wMine, lastOutcome>>

AfterPushRefusedFetchFail ==
  /\ wpc = "push_refused"
  /\ failedAt' = "recent"
  /\ Return("unknown", wRid, wDigest, 0, TRUE)
  /\ ClearWrite
  /\ UNCHANGED <<remote, nextCid, commitRid, commitDigest, commitParent,
                 trackingHead, fetchedAt, requests>>

\* --- Next-state relation ---

Next ==
  \/ ExternalPush
  \/ \E r \in Rids, d \in Digests : ExternalReplicaPush(r, d)
  \/ TickTTL
  \/ ServerRestart
  \/ \E r \in Rids : EvictRequest(r)
  \/ \E r \in Rids, d \in Digests : BeginWrite(r, d)
  \/ \E r \in Rids, d \in Digests : BeginWriteFetchFail(r, d)
  \/ Commit
  \/ PushOk
  \/ PushTimeoutLanded
  \/ PushRefused
  \/ AfterPushRefusedFetchOk
  \/ AfterPushRefusedFetchFail

Spec == Init /\ [][Next]_vars

\* --- Invariants ---

TypeOK ==
  /\ nextCid \in 1..(MaxCid + 1)
  /\ trackingHead \in 0..MaxCid
  /\ fetchedAt \in {"none", "fresh", "stale"}
  /\ failedAt \in {"none", "recent"}
  /\ wpc \in {"idle", "resolved", "committed", "push_refused"}

TrackingHeadOnRemote ==
  RemoteIndex(trackingHead) > 0

AtMostOneCommitPerRid ==
  \A i, j \in 1..Len(remote) :
    (i /= j /\ commitRid[remote[i]] \in Rids) =>
      commitRid[remote[i]] /= commitRid[remote[j]]

DigestConsistency ==
  lastOutcome.kind \in {"landed", "replayed"} =>
    /\ RemoteIndex(lastOutcome.sha) > 0
    /\ commitRid[lastOutcome.sha] = lastOutcome.rid
    /\ commitDigest[lastOutcome.sha] = lastOutcome.digest

\* Whenever the server has local knowledge of rid (in memory or in trackingHead),
\* it NEVER claims "nothing was written" if a commit for rid was already on remote.
NoFalseNothingWrittenWhenKnown ==
  (lastOutcome.kind = "nothing_written" /\ lastOutcome.knownLocally) =>
    ~lastOutcome.alreadyOnRemote

=============================================================================
