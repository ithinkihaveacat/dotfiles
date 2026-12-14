export type BriefResponse = {
  status: "ok" | "catalog" | "not_found" | "error";
  target?: string;
  error_kind?: string;
  error?: string;
  path?: string;
  rubric_path?: string;
  briefing?: string;
  receipt_markdown?: string;
  system_context?: string;
};

declare module "claude-code" {
  interface PluginState {
    "learn-about": {
      /** Loaded briefings keyed by target, re-added after compaction. */
      briefings: Record<string, string>;
    };
  }
}
