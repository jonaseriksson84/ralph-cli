export interface StreamEvent {
  type: string;
  message?: {
    content?: Array<{ type: string; text?: string }>;
  };
  result?: string;
}

export function parseStreamLine(line: string): StreamEvent | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("{")) return null;
  try {
    return JSON.parse(trimmed) as StreamEvent;
  } catch {
    return null;
  }
}

export function extractAssistantText(event: StreamEvent): string | null {
  if (event.type !== "assistant") return null;
  const parts = event.message?.content;
  if (!parts) return null;
  const texts: string[] = [];
  for (const part of parts) {
    if (part.type === "text" && part.text) {
      texts.push(part.text);
    }
  }
  return texts.length > 0 ? texts.join("") : null;
}

export function extractResult(event: StreamEvent): string | null {
  if (event.type !== "result") return null;
  return event.result ?? null;
}

export function isComplete(text: string): boolean {
  return text.includes("<promise>COMPLETE</promise>");
}
