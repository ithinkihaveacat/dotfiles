# Activity Reports

Read this when asked for a weekly, monthly, or quarterly summary of tracked
work. An activity report turns private tracker records into a short,
outward-facing summary of what was achieved, why it matters, and what comes
next.

If root `AGENTS.md` sets a custom audience, scope, grouping, or layout, follow
that first. Otherwise, use the defaults below.

## Extracting the Right Work

A private tracker mixes **outward outcomes** (work shipped, unblocked, learned,
or decided) with **personal upkeep** (private scripts, agent skills, tracker
hygiene, account setup, admin notes).

- **Filter for the audience:** Unless asked for a personal log, include tooling
  or setup work only if the tool was shared. Otherwise report the outcome it
  enabled and drop the scaffolding.
- **Read task bodies, not just titles:** Check `## Outcome` and `## Findings` in
  `done` and `cancelled` tasks. Never phrase a local draft or `todo` item as
  already filed or sent.
- **Verify live blockers:** Check `wait_for` gates (`taskgo triage` plus any
  external trackers it does not poll) so already-landed items are reported as
  shipped or unblocked.
- **Strip private details:** Remove session URIs (`<agent>://`), `TASK-XXXXX`
  IDs, local branch names, tracker paths, credentials, and embargoed names.
- **Keep meta-notes in chat:** Leave the report ready to paste. Put notes about
  omissions, grouping choices, or stale gates in your chat reply.

## Shaping the Report

- **Use Plain English:** Explain what changed and why it matters in everyday
  words. Replace internal class names, schemas, and check codes with clear
  domain terms. Mention test methods only when the method itself is the story.
- **Select, do not compress:** Each bullet is a signpost, not an inventory.
  Write 1–3 short sentences per bullet with at most 1–2 headline numbers and 1–2
  representative examples. Aim for a 1–2 minute read (~300–600 words for a
  weekly or biweekly update). Hit that target by cutting minor findings and
  backstory—never by cramming clauses into dense sentences.
- **Lead with impact:** Roll related tasks into one bullet (drop dead ends and
  routine plumbing). Track a bug's whole arc in one bullet naming its furthest
  state (reported, acknowledged, fix in flight, shipped).
- **Link only real outputs:** Add at most one canonical `https://` URL per
  deliverable—and only if the reader can open it and it is an output you built
  or an upstream bug you are tracking. Do not link input reading material,
  personal repos, or admin tickets.
- **Group by domain or stakeholder:** Group by topic or stakeholder (using the
  project README's `**Domain / Stakeholders:**` line if present), not by folder
  names. Scale detail to the horizon: milestones and active blockers (weekly),
  consolidated milestones (monthly), systemic outcomes (quarterly).
- **Keep non-terminal work brief:** Put active milestones and real blockers in
  `Next`. Mention a `cancelled` task only if its finding saves the audience
  future work.

## Coherence Pass

Extracting across many projects creates tunnel vision and stray fragments. After
assembling and stripping the draft, read it cold (or ask a fresh subagent to
review only the draft and target audience):

1. **Relevance:** Drop any bullet that survived only because a folder had
   commits—especially setup or query work whose main finding was already merged
   into another bullet.
1. **Length and flow:** If the draft exceeds ~600 words, or any bullet stacks
   more than two numbers or long clauses, cut secondary details until every
   sentence reads easily.
1. **Accuracy:** Check that stripped text does not overstate impact or turn
   `todo` items into sent actions. Spot-check links against the underlying tasks
   to confirm each is an audience-facing deliverable or upstream issue.

## Example Layout

Adapt structure and length to the audience and root `AGENTS.md`:

```markdown
- [Author Name / Handle]
    - Last [Week | Two Weeks | Month]
        - **[Domain 1]**
            - **[Stakeholder or Area]**
                - **[Outcome or Milestone]**: [1-3 short plain-English sentences on the main takeaway and why it matters, linking the deliverable when published].
                - **[Bug or Investigation]**: [Main finding, impact, and furthest upstream state reached].
        - **[Domain 2]**
            - **[Outcome]**: [What changed and who or what it unblocks].
    - Next
        - **[Domain 1]**: [Top upcoming handoff or active external dependency].
```
