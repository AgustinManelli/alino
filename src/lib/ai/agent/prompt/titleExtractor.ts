function stripInternalTags(text: string): string {
  return text
    .replace(
      /(?:<!--\s*(?:CONVERSATION_)?TITLE:\s*.*?\s*-->|\[(?:CONVERSATION_)?TITLE:\s*.*?\])/gi,
      "",
    )
    .replace(/\n?\s*\[actions:\s*[^\]]*\]/gi, "")
    .replace(/\n?\s*<!--\s*tool_history:\s*.*?-->/gi, "")
    .trim();
}

export function extractConversationTitle(text: string): {
  cleanText: string;
  title?: string;
} {
  const titleTagPattern =
    /(?:<!--\s*(?:CONVERSATION_)?TITLE:\s*(.*?)\s*-->|\[(?:CONVERSATION_)?TITLE:\s*(.*?)\])/i;
  const match = text.match(titleTagPattern);
  const cleanText = stripInternalTags(text);

  if (!match) {
    return { cleanText };
  }

  const raw = (match[1] || match[2] || "")
    .replace(/^["'«“]|["'»”]$/g, "")
    .replace(/\.$/, "")
    .trim();

  if (raw.length > 0 && raw.length <= 60) {
    return { cleanText, title: raw };
  }

  return { cleanText };
}
