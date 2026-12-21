import type { AgentChatMessage } from "../types";

export const MAX_RECENT_TURNS = 6;
const MAX_OBSERVATION_CHARS = 2800;
const MAX_MESSAGE_CHARS = 1600;

export interface CompactMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

function summarizeToolCalls(toolCalls: unknown): string | null {
  if (!Array.isArray(toolCalls) || toolCalls.length === 0) return null;

  const entries: string[] = [];
  for (const raw of toolCalls.slice(0, 6)) {
    if (typeof raw !== "object" || raw === null) continue;
    const toolName =
      "toolName" in raw && typeof raw.toolName === "string"
        ? raw.toolName
        : null;
    if (!toolName) continue;

    const params =
      "params" in raw &&
      typeof raw.params === "object" &&
      raw.params !== null &&
      !Array.isArray(raw.params)
        ? (raw.params as Record<string, unknown>)
        : {};

    const label =
      typeof params.task_content === "string"
        ? params.task_content.slice(0, 40)
        : typeof params.list_name === "string"
          ? params.list_name.slice(0, 40)
          : typeof params.folder_name === "string"
            ? params.folder_name.slice(0, 40)
            : "";

    entries.push(label ? `${toolName}("${label}")` : toolName);
  }

  return entries.length > 0 ? `<!-- tool_history: ${entries.join(", ")} -->` : null;
}

function clampText(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars)}…`;
}

export function buildConversationWindow(
  messages: AgentChatMessage[],
  maxMessages: number = MAX_RECENT_TURNS,
): CompactMessage[] {
  const windowed = messages
    .filter((m) => Boolean(m.content && m.content.trim()))
    .slice(-maxMessages);

  return windowed.map((msg) => {
    const role: "user" | "assistant" | "system" =
      msg.role === "user"
        ? "user"
        : msg.role === "system"
          ? "system"
          : "assistant";

    const baseContent = clampText(msg.content, MAX_MESSAGE_CHARS);

    if (role === "assistant") {
      const digest = summarizeToolCalls(msg.tool_calls);
      if (digest) {
        return { role, content: `${baseContent}\n${digest}` };
      }
    }

    return { role, content: baseContent };
  });
}

export function compactToolObservation(result: unknown): unknown {
  if (result === null || result === undefined) return { ok: true };

  try {
    const serialized = JSON.stringify(result);
    if (serialized.length <= MAX_OBSERVATION_CHARS) {
      return result;
    }

    if (Array.isArray(result)) {
      return {
        truncated: true,
        total: result.length,
        sample: result.slice(0, 12),
      };
    }

    if (typeof result === "object") {
      const record = result as Record<string, unknown>;
      const compacted: Record<string, unknown> = { truncated: true };
      for (const [key, value] of Object.entries(record)) {
        if (Array.isArray(value)) {
          compacted[key] = value.slice(0, 12);
          compacted[`${key}_total`] = value.length;
        } else if (typeof value === "string" && value.length > 500) {
          compacted[key] = `${value.slice(0, 500)}…`;
        } else {
          compacted[key] = value;
        }
      }
      return compacted;
    }

    return `${String(result).slice(0, MAX_OBSERVATION_CHARS)}…`;
  } catch {
    return { error: "OBSERVATION_SERIALIZATION_FAILED" };
  }
}
