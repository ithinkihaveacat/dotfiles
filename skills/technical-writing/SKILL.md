---
name: technical-writing
description: >-
  Guidelines and structural standards for authoring, reviewing, and editing
  engineering documents with a factual, collegial, and understated tone. Covers
  analytical reports, bug reports, known issues, friction logs, commit messages,
  PR descriptions, review and issue comments, technical outreach, and Getting
  Started guides. Use when drafting or reviewing engineering prose, empirical
  analyses, issue reports, PRs, commits, comments, partner outreach, or
  onboarding guides.
---

# Technical Writing Style Guidelines

This skill provides guidelines and structural standards for authoring and
reviewing engineering documents and peer technical communication.

## Core Principles

These principles apply across every document type in this skill:

- **Plain English & Calm Restraint:** Be direct, clear, and factual. Avoid
  corporate speak, cheerleading (*"massive quality-of-life improvement"*,
  *"absolute powerhouse"*), alarmist labels (*"completely broken"*,
  *"unacceptable regression"*), and LLM flourishes. State benefits and defects
  matter-of-factly.
- **Show Cause and Consequence:** Prove why something matters through concrete
  mechanics, evidence, and observable outcomes rather than adjectives or bare
  priority labels. Code and logs already explain *what* changed; your writing
  should explain *why* and provide enough context to stand on its own.
- **Separate Facts from Hypotheses:** Describe observable behavior and verified
  evidence cleanly. Isolate root-cause hypotheses, speculation, projections, and
  unverified agent analysis into dedicated or explicitly labeled sections (for
  example, an optional `Analysis` section or *"Agent analysis (unverified):
  ..."*).
- **Charitable Context & Peer Ownership:** Before proposing changes to an
  awkward API, flag, or workflow, explain the historical or system context
  behind how it behaves today. When flagging behavior observed from outside a
  team's codebase (black-box testing, traces, or a single build), leave room for
  unknown flags, newer builds, or local setup differences. Respect the receiving
  team's craft and favor trade-offs over dictation.
- **Match Posture & Depth to Audience and Venue:** Scale detail proportionally
  to complexity and severity. When starting a technical outreach thread, meeting
  invite, or role-scoped peer ticket, lead with the signal unique to your role
  and hold back exhaustive solutions or internal figures for follow-up—unless
  self-contained reproduction is the explicit goal.
- **Self-Contained & Privacy-Safe:** Write documents that make sense without
  access to your local environment—never reference local agent sessions,
  artifact directories, or unattached local files. Treat external venues and
  trackers as public unless explicitly designated internal: never leak internal
  repository URLs, confidential path structures, or unvetted internal metrics.

## Document Types & Reference Material

Consult the reference guide that matches what you are authoring or reviewing:

### Issues & Investigations

- **[Analytical Reports](references/analytical-reports.md)** — Structuring
  data-backed analyses, UX and telemetry studies, and persuasive engineering
  reports with neutral prose and controlled comparisons.
- **[Bug Reports](references/bug-reports.md)** — Documenting defects factually
  and choosing the right reporting posture (forensic, role-scoped, or
  lightweight) for the audience, relationship, and severity.
- **[Known Issues](references/known-issues.md)** — Translating unfixed
  constraints or "working as intended" behavior into workaround-first
  documentation for users and developers.
- **[Friction Logs](references/friction-logs.md)** — Documenting chronological
  first-time user journeys, setup hurdles, and tool evaluations.

### Code Changes & Reviews

- **[Change Descriptions](references/change-descriptions.md)** — Authoring
  commit messages (permanent technical *why*) and PR descriptions (goal vs.
  implementation, trade-offs, and reviewer verification).
- **[Comments](references/comments.md)** — Writing collegial, understated, and
  empirically grounded code review and issue tracker comments.

### Developer Documentation

- **[Getting Started Guides](references/getting-started-guides.md)** — Building
  action-oriented onboarding golden paths optimized for both humans and AI
  agents.
