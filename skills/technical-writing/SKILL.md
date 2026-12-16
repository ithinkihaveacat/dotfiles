---
name: technical-writing
description: >-
  Guidelines and structural standards for authoring, reviewing, and editing
  engineering documents with a factual, collegial, and constructive tone. Covers
  analytical reports, bug reports, known issues, friction logs, PR descriptions,
  commit message prose, comments, emails, TODO/task lists, Getting Started
  guides, and Agent Skills (SKILL.md)—workflow skills, criterion skills, and
  knowledge skills. Use when drafting
  or reviewing technical documentation, empirical analyses or position memos,
  friction logs, issue reports, PR descriptions, emails, onboarding guides, or
  agent skill files, or when reorganizing a knowledge skill.
---

# Technical Writing Style Guidelines

This skill provides guidelines and formatting standards for authoring various
types of technical and engineering documents.

## Core Principles

When writing or editing technical content, adhere to the following tonal and
structural principles:

- **Plain English:** Be direct, clear, and factual. Avoid corporate speak,
  overly formal detachment, and excessive jargon.
- **Constructive & Collegial:** Position yourself as an enthusiastic peer who
  wants the tool to succeed. Be supportive of the tool/library authors while
  remaining objective about the facts. Frame friction as opportunities for
  clarity, not as failures.
- **Avoid Exaggeration:** Do not use colloquial "cheerleading", subjective, or
  exclamatory language (e.g., avoid phrases like "massive quality-of-life
  improvement," "this tool shines," or "absolute powerhouse"). State the benefit
  factually instead (e.g., "This significantly simplifies parsing").
- **Focus on the "Why" & Context:** Assume the reader knows the codebase but not
  the specific problem you are solving. Provide enough background that the
  document makes sense in isolation. The code/log explains _what_ changed and
  _how_; your writing must explain _why_.
- **Defend Your Decisions:** Proactively explain controversial choices,
  trade-offs, or omissions (e.g., why tests weren't added, why a specific
  library was chosen).
- **Prohibition on Speculation:** Maintain objectivity. Do not interpret intent
  or attach qualitative judgment to behavior. Describe observable symptoms and
  factual outcomes. Save technical reasoning, hypotheses, and root cause
  analysis for dedicated "Analysis" or "Rationale" sections (or, in TODO items,
  the "Sketch" field; for labeled projections and mechanisms under study in
  reusable skills, see
  [Workflow Skills](references/workflow-skills.md#empirical-claims-approximate-figures--external-evidence-logging)).

## Document Types & Reference Material

Depending on the specific document you are authoring or reviewing, consult the
relevant reference guide:

- **[Analytical Reports](references/analytical-reports.md)** — Structuring
  data-backed analyses, UX and telemetry studies, and persuasive engineering
  reports with neutral prose and controlled comparisons.
- **[Friction Logs](references/friction-logs.md)** — Documenting first-time user
  journeys, setup hurdles, and CLI walkthroughs.
- **[Bug Reports](references/bug-reports.md)** — Documenting defects, crashes,
  reproduction steps, and unexpected behaviors factually, and choosing the right
  reporting posture (forensic, role-scoped, or lightweight) for the audience and
  relationship.
- **[Known Issues](references/known-issues.md)** — Explaining "working as
  intended" constraints, upstream limitations, and workarounds for end users.
- **[Commit Messages](references/commit-messages.md)** — Authoring the technical
  "why", context, and permanent history behind changes.
- **[PR Descriptions](references/pr-descriptions.md)** — Summarizing intent,
  justifying trade-offs, and guiding reviewers through diffs.
- **[Comments](references/comments.md)** — Writing collegial, understated, and
  empirically grounded code review and issue tracker comments.
- **[Emails](references/email.md)** — Writing technical outreach, follow-up, and
  partner communication emails with appropriate humility and conversational
  hooks.
- **[TODO Items](references/todos.md)** — Capturing tasks with Goal, Criteria,
  and Sketch fields without hardening into premature plans.
- **[Getting Started Guides](references/getting-started-guides.md)** — Building
  action-oriented onboarding golden paths from zero to first result.
- **[Workflow Skills](references/workflow-skills.md)** — Deciding what earns a
  place in a reusable skill, and authoring modular, decoupled `SKILL.md` files
  and reference documents for skills that teach how to perform a class of task
  or operate a tool. Clarifies and expands on
  [agentskills.io](https://agentskills.io/).
- **[Criterion Skills](references/criterion-skills.md)** — Authoring
  verification-first skills built around a verifiable bar an app or system
  should satisfy (Goal → Verification → Implementation), including device-tier
  testing matrices and platform blind spots. Clarifies and expands on
  [agentskills.io](https://agentskills.io/).
- **[Knowledge Skills](references/knowledge-skills.md)** — Structuring and
  maintaining skills that record current facts about particular systems,
  accounts, people, and places. Clarifies and expands on
  [agentskills.io](https://agentskills.io/).
