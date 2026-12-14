export type BriefResponse = {
  status: "ok" | "catalog" | "not_found" | "error";
  target?: string;
  error_kind?: string;
  error?: string;
  path?: string;
  briefing?: string;
  receipt_markdown?: string;
  system_context?: string;
};

declare module "claude-code" {
  interface PluginState {
    "learn-about": {
      /** Loaded reference briefings keyed by target name, surviving compaction. */
      briefings: Record<string, string>;
    };
  }
}
