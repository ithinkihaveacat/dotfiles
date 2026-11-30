--------------------------- MODULE PinboardMirror ---------------------------
(*
  TLA+ model of pinboard's 3-party mirror synchronization protocol
  (skills/pinboard/scripts/pinboard: catch_up, commit_change, run_sync,
  run_add, run_update, patch_mirror, LocalState).

  Models the interaction between:
    - Pinboard API (authoritative upstream): bookmarks + monotonic update_time
    - Git remote (origin/main): sequence of mirror commits, also pushed to by
      other clones
    - Local clone: HEAD (may be ahead/behind/diverged from remote),
      state.json's committed update_time, and uncommitted LocalState.update_time

  Constants:
    Urls                 - finite set of bookmark URLs (e.g. {"u1", "u2"})
    MaxTime              - upper bound on Pinboard update_time
    MaxCommits           - upper bound on commit IDs allocated
    ClearOnConflictReset - TRUE = faithful catch_up(); FALSE = mutation check
    ClearOnCommitReset   - TRUE = faithful commit_change(); FALSE = pre-fix
*)
EXTENDS Sequences, FiniteSets, Naturals

CONSTANTS Urls, MaxTime, MaxCommits, ClearOnConflictReset, ClearOnCommitReset

VARIABLES
  \* --- Pinboard API (authoritative upstream) ---
  pbBookmarks,      \* [u \in Urls -> 0..MaxTime] (0 = absent, >0 = version)
  pbTime,           \* Monotonic Pinboard update_time (0..MaxTime)

  \* --- Git remote (origin/main) ---
  remoteHead,       \* Record [id, bookmarks, stateTime]
  remoteHistory,    \* Set of commit IDs on remote's chain
  nextCid,          \* Next commit ID to allocate

  \* --- Local clone ---
  localHead,        \* Record [id, bookmarks, stateTime]
  localAncestors,   \* Set of commit IDs reachable from localHead
  localStateTime,   \* Uncommitted LocalState.data["update_time"] (0 = unset)

  \* --- Ghost/oracle state ---
  lastSyncSkipped,  \* TRUE right after run_sync took the known == update_time skip
  lastSkippedStale, \* TRUE if localHead.bookmarks /= pbBookmarks when sync skipped
  silentDrop        \* TRUE if commit_change dropped an earlier unpushed commit without clearing/warning

vars == <<
  pbBookmarks, pbTime,
  remoteHead, remoteHistory, nextCid,
  localHead, localAncestors, localStateTime,
  lastSyncSkipped, lastSkippedStale, silentDrop
>>

\* --- Helpers ---

Max(a, b) == IF a >= b THEN a ELSE b

LocalAhead  == localHead.id \notin remoteHistory
LocalBehind == remoteHead.id \notin localAncestors

\* Known watermark in run_sync (skills/pinboard/scripts/pinboard)
KnownTime(commitRec, lsTime) == Max(commitRec.stateTime, lsTime)

InitCommit == [id |-> 1, bookmarks |-> [u \in Urls |-> 0], stateTime |-> 0]

\* --- Initial state ---

Init ==
  /\ pbBookmarks = [u \in Urls |-> 0]
  /\ pbTime = 0
  /\ remoteHead = InitCommit
  /\ remoteHistory = {1}
  /\ nextCid = 2
  /\ localHead = InitCommit
  /\ localAncestors = {1}
  /\ localStateTime = 0
  /\ lastSyncSkipped = FALSE
  /\ lastSkippedStale = FALSE
  /\ silentDrop = FALSE

\* --- External environment actions ---

\* User adds/edits a bookmark directly in Pinboard (outside this clone)
PinboardExternalChange(u) ==
  /\ u \in Urls
  /\ pbTime < MaxTime
  /\ LET t == pbTime + 1
     IN
       /\ pbTime' = t
       /\ pbBookmarks' = [pbBookmarks EXCEPT ![u] = t]
       /\ lastSyncSkipped' = FALSE
       /\ lastSkippedStale' = FALSE
       /\ silentDrop' = FALSE
       /\ UNCHANGED <<remoteHead, remoteHistory, nextCid,
                      localHead, localAncestors, localStateTime>>

\* Another clone pushes a patch commit to origin/main
OtherClonePatch(u) ==
  /\ u \in Urls
  /\ nextCid <= MaxCommits
  /\ pbBookmarks[u] > 0
  /\ remoteHead.bookmarks[u] /= pbBookmarks[u]
  /\ LET cid == nextCid
         newRec == [
           id        |-> cid,
           bookmarks |-> [remoteHead.bookmarks EXCEPT ![u] = pbBookmarks[u]],
           stateTime |-> remoteHead.stateTime
         ]
     IN
       /\ remoteHead' = newRec
       /\ remoteHistory' = remoteHistory \cup {cid}
       /\ nextCid' = nextCid + 1
       /\ lastSyncSkipped' = FALSE
       /\ lastSkippedStale' = FALSE
       /\ silentDrop' = FALSE
       /\ UNCHANGED <<pbBookmarks, pbTime, localHead, localAncestors, localStateTime>>

\* --- run_sync (skills/pinboard/scripts/pinboard: run_sync + catch_up) ---

SyncSkip ==
  /\ \E catchUpHead \in {localHead, remoteHead} :
     \E catchUpAnc \in {localAncestors, remoteHistory} :
     \E catchUpReset \in BOOLEAN :
       /\ \/ (~LocalAhead /\ ~LocalBehind /\ catchUpHead = localHead /\ catchUpAnc = localAncestors /\ ~catchUpReset)
          \/ (LocalBehind /\ ~LocalAhead /\ catchUpHead = remoteHead /\ catchUpAnc = remoteHistory /\ ~catchUpReset)
          \/ (LocalAhead /\ ~LocalBehind /\ catchUpHead = localHead /\ catchUpAnc = localAncestors /\ ~catchUpReset)
          \/ (LocalAhead /\ LocalBehind /\ catchUpHead = remoteHead /\ catchUpAnc = remoteHistory /\ catchUpReset)
       /\ LET newLsTime == IF catchUpReset /\ ClearOnConflictReset THEN 0 ELSE localStateTime
              known     == KnownTime(catchUpHead, newLsTime)
          IN
            /\ \E u \in Urls : catchUpHead.bookmarks[u] > 0
            /\ known = pbTime
            /\ localHead' = catchUpHead
            /\ localAncestors' = catchUpAnc
            /\ localStateTime' = newLsTime
            /\ lastSyncSkipped' = TRUE
            /\ lastSkippedStale' = (catchUpHead.bookmarks /= pbBookmarks)
            /\ silentDrop' = FALSE
            /\ UNCHANGED <<pbBookmarks, pbTime, remoteHead, remoteHistory, nextCid>>

SyncFull(pushOk) ==
  /\ pushOk \in BOOLEAN
  /\ nextCid <= MaxCommits
  /\ \E catchUpHead \in {localHead, remoteHead} :
     \E catchUpAnc \in {localAncestors, remoteHistory} :
     \E catchUpReset \in BOOLEAN :
       /\ \/ (~LocalAhead /\ ~LocalBehind /\ catchUpHead = localHead /\ catchUpAnc = localAncestors /\ ~catchUpReset)
          \/ (LocalBehind /\ ~LocalAhead /\ catchUpHead = remoteHead /\ catchUpAnc = remoteHistory /\ ~catchUpReset)
          \/ (LocalAhead /\ ~LocalBehind /\ catchUpHead = localHead /\ catchUpAnc = localAncestors /\ ~catchUpReset)
          \/ (LocalAhead /\ LocalBehind /\ catchUpHead = remoteHead /\ catchUpAnc = remoteHistory /\ catchUpReset)
       /\ LET known == KnownTime(catchUpHead, IF catchUpReset /\ ClearOnConflictReset THEN 0 ELSE localStateTime)
          IN
            /\ ((\A u \in Urls : catchUpHead.bookmarks[u] = 0) \/ known /= pbTime)
            /\ LET changed == (catchUpHead.bookmarks /= pbBookmarks) \/ (\A u \in Urls : catchUpHead.bookmarks[u] = 0)
                   cid == nextCid
                   newCommit == [
                     id        |-> cid,
                     bookmarks |-> pbBookmarks,
                     stateTime |-> IF changed THEN pbTime ELSE catchUpHead.stateTime
                   ]
                   canPush == (remoteHead.id \in catchUpAnc)
               IN
                 /\ (pushOk => canPush)
                 /\ IF changed
                    THEN /\ localHead' = newCommit
                         /\ localAncestors' = catchUpAnc \cup {cid}
                         /\ nextCid' = nextCid + 1
                         /\ IF pushOk
                            THEN /\ remoteHead' = newCommit
                                 /\ remoteHistory' = remoteHistory \cup {cid}
                            ELSE UNCHANGED <<remoteHead, remoteHistory>>
                    ELSE /\ localHead' = catchUpHead
                         /\ localAncestors' = catchUpAnc
                         /\ UNCHANGED <<remoteHead, remoteHistory, nextCid>>
                 /\ localStateTime' = pbTime
                 /\ lastSyncSkipped' = FALSE
                 /\ lastSkippedStale' = FALSE
                 /\ silentDrop' = FALSE
                 /\ UNCHANGED <<pbBookmarks, pbTime>>

\* --- run_add / run_update -> patch_mirror -> commit_change(retry=True) ---

WritePatch(u, mutatePb, push1Ok) ==
  /\ u \in Urls
  /\ mutatePb \in BOOLEAN
  /\ push1Ok \in BOOLEAN
  /\ nextCid <= MaxCommits
  /\ (mutatePb => pbTime < MaxTime)
  /\ (~mutatePb => pbBookmarks[u] > 0)
  /\ LET newPbTime == IF mutatePb THEN pbTime + 1 ELSE pbTime
         newPbBm   == IF mutatePb THEN [pbBookmarks EXCEPT ![u] = newPbTime] ELSE pbBookmarks
         liveVal   == newPbBm[u]
         after1    == [localHead.bookmarks EXCEPT ![u] = liveVal]
         cid       == nextCid
     IN
       /\ after1 /= localHead.bookmarks
       /\ IF push1Ok
          THEN /\ ~LocalBehind
               /\ LET c == [id |-> cid, bookmarks |-> after1, stateTime |-> localHead.stateTime]
                  IN
                    /\ pbTime' = newPbTime
                    /\ pbBookmarks' = newPbBm
                    /\ localHead' = c
                    /\ localAncestors' = localAncestors \cup {cid}
                    /\ remoteHead' = c
                    /\ remoteHistory' = remoteHistory \cup {cid}
                    /\ nextCid' = nextCid + 1
                    /\ silentDrop' = FALSE
                    /\ UNCHANGED localStateTime
                    /\ lastSyncSkipped' = FALSE
                    /\ lastSkippedStale' = FALSE
          ELSE LET hadUnpushed == LocalAhead
                   after2 == [remoteHead.bookmarks EXCEPT ![u] = liveVal]
                   c == [id |-> cid, bookmarks |-> after2, stateTime |-> remoteHead.stateTime]
               IN
                 /\ pbTime' = newPbTime
                 /\ pbBookmarks' = newPbBm
                 /\ IF after2 /= remoteHead.bookmarks
                    THEN /\ localHead' = c
                         /\ localAncestors' = remoteHistory \cup {cid}
                         /\ remoteHead' = c
                         /\ remoteHistory' = remoteHistory \cup {cid}
                         /\ nextCid' = nextCid + 1
                    ELSE /\ localHead' = remoteHead
                         /\ localAncestors' = remoteHistory
                         /\ UNCHANGED <<remoteHead, remoteHistory, nextCid>>
                 /\ localStateTime' = IF hadUnpushed /\ ClearOnCommitReset THEN 0 ELSE localStateTime
                 /\ silentDrop' = (hadUnpushed /\ ~ClearOnCommitReset)
                 /\ lastSyncSkipped' = FALSE
                 /\ lastSkippedStale' = FALSE

\* --- Next-state relation ---

Next ==
  \/ \E u \in Urls : PinboardExternalChange(u)
  \/ \E u \in Urls : OtherClonePatch(u)
  \/ SyncSkip
  \/ \E pushOk \in BOOLEAN : SyncFull(pushOk)
  \/ \E u \in Urls, mutatePb \in BOOLEAN, push1Ok \in BOOLEAN : WritePatch(u, mutatePb, push1Ok)

Spec == Init /\ [][Next]_vars

\* --- Invariants ---

TypeOK ==
  /\ pbTime \in 0..MaxTime
  /\ localStateTime \in 0..MaxTime
  /\ nextCid \in 1..(MaxCommits + 1)

\* Promise 1: run_sync NEVER skips posts/all when localHead is missing Pinboard changes
NoSilentStaleSkip ==
  ~lastSkippedStale

\* Promise 2: commit_change(retry=True) NEVER silently drops earlier unpushed commits
\* without warning and clearing local watermarks
NoSilentDropOnReset ==
  ~silentDrop

=============================================================================
