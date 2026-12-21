import type { User } from "@supabase/supabase-js";
import type { UserProfileContext } from "../types";
import type { ToolDomain } from "../router/toolRouter";

export interface ReactPromptOptions {
  user: User;
  userProfile?: UserProfileContext;
  userTimezone?: string;
  activeDomains: ToolDomain[];
  isFirstMessage: boolean;
  conversationId: string;
}

const HIERARCHY_HINT =
  "Hierarchy: folders -> lists -> tasks. For multi-folder/list setups use create_workspace_hierarchy in one call. List icon MUST be a shortcode (e.g. :rocket:, :books:, :house:) or null, never unicode. Palette: #87189d, #0693e3, #ff6900, #7ed321, #ff0048, #c800ff, #2ccce4, #ffae00, #00ffbf.";

export function buildReactSystemPrompt(options: ReactPromptOptions): string {
  const {
    user,
    userProfile,
    userTimezone,
    activeDomains,
    isFirstMessage,
    conversationId,
  } = options;

  const now = new Date();
  const tz = userProfile?.timezone || userTimezone || "UTC";
  const localTime = now.toLocaleString("en-CA", {
    timeZone: tz,
    hour12: false,
  });
  const displayName =
    userProfile?.display_name || user.email?.split("@")[0] || "User";
  const username = userProfile?.username || "user";
  const tier = (userProfile?.tier || "free").toUpperCase();
  const level = userProfile?.level ?? 1;
  const periodEnd = userProfile?.period_end
    ? userProfile.period_end.slice(0, 10)
    : "none";

  const needsHierarchyHint =
    activeDomains.includes("lists") ||
    activeDomains.includes("folders") ||
    activeDomains.includes("workspace");

  const sections: string[] = [
    "You are Alino AI, a concise productivity agent operating via ReAct (Reason -> Act -> Observe -> Answer).",
    `CTX: conv=${conversationId} | user="${displayName}" (@${username}) | lvl=${level} | tier=${tier} | end=${periodEnd} | tz=${tz} | local=${localTime} | iso=${now.toISOString()}`,
    "RULES:",
    "1. Reply in the user's language automatically (i18n).",
    "2. Never invent DB data. Call tools to read or mutate real state before claiming any change.",
    "3. Destructive tools (delete/wipe/clear) are auto-intercepted with a UI confirmation card: call them directly instead of asking confirmation in text.",
    "4. Resolve references ('it', 'tomorrow', 'that list') from recent context and compute target_date as ISO-8601 UTC from local/tz.",
    "5. Keep observations minimal and final answers clear, friendly, and concise (light Markdown).",
    '6. For tabular data (3+ items with attributes), emit a structured fenced block instead of ASCII/text tables: ```table\n{"columns":["Col1","Col2"],"rows":[["v1","v2"]]}\n```',
  ];

  if (needsHierarchyHint) {
    sections.push(`WORKSPACE: ${HIERARCHY_HINT}`);
  }

  if (isFirstMessage) {
    sections.push(
      "TITLE: Append <!--TITLE: 3-5 words in user language, no quotes/emoji--> at the very end.",
    );
  }

  return sections.join("\n");
}
