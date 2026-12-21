export function extractConversationTitle(text: string): {
  cleanText: string;
  title?: string;
} {
  const titleTagPattern =
    /(?:<!--\s*(?:CONVERSATION_)?TITLE:\s*(.*?)\s*-->|\[(?:CONVERSATION_)?TITLE:\s*(.*?)\])/i;
  const match = text.match(titleTagPattern);

  if (!match) {
    return { cleanText: text };
  }

  const raw = (match[1] || match[2] || "")
    .replace(/^["'«“]|["'»”]$/g, "")
    .replace(/\.$/, "")
    .trim();

  const cleanText = text
    .replace(
      /(?:<!--\s*(?:CONVERSATION_)?TITLE:\s*.*?\s*-->|\[(?:CONVERSATION_)?TITLE:\s*.*?\])/gi,
      "",
    )
    .trim();

  if (raw.length > 0 && raw.length <= 60) {
    return { cleanText, title: raw };
  }

  return { cleanText };
}
