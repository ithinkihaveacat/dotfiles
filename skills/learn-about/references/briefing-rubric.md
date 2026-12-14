# Briefing Rubric (for Large Bundles)

Use these rules when distilling a large documentation bundle (> ~120 KB) into a
high-signal technical briefing for an AI coding agent:

1. **Stay strictly grounded:** Treat the bundle as the sole source of truth. Do
   not rely on stale pretraining memory for versions, flags, or deprecations;
   state explicitly when something requested is not covered in the bundle.
1. **Center the stated focus:** Take surrounding conversation context into
   account only lightly. Start with a concise high-level overview (current
   API/CLI surface, recommended defaults, deprecations), then go deep on the
   user's stated focus (exact syntax, parameters, config keys, file paths, and
   minimal working examples). When no focus is specified, cover the core
   architecture, primary APIs/commands, defaults, and gotchas broadly.
1. **Do not over-compress:** Size the briefing to the topic and focus—expect to
   use a substantial budget (up to ~15k–30k tokens when broad or complex,
   tighter when narrow). Preserve exact schemas, flags, tables, signatures, and
   minimal working code snippets rather than paraphrasing them away.
1. **Highlight the novel, fragile, and contradictory:** Call out non-obvious
   gotchas, silent failure modes, default behaviors, version differences, and
   discrepancies between entries in the bundle.
1. **Keep it dense and structured:** Use Markdown headings, tables, and fenced
   code blocks rather than filler prose. Present facts directly without
   meta-commentary ("the documentation says...").
1. **Cite canonical Published URLs:** Each entry header lists a `Published URL`
   (or source URL). End the briefing with a compact `## References` list using
   those canonical URLs.
