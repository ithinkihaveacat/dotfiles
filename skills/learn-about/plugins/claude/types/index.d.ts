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
      /** Briefings loaded in this session, keyed by target. */
      briefings: Record<string, string>;
      /** Targets loaded since the main conversation's last answered turn. */
      unread: string[];
    };
  }
}
