export const CHAT_PAGE_SIZE = 50;
export type ChatPageDirection = "latest" | "before" | "after";
export type ChatCursor = { id: string; createdAt: string };

export function cursorForMessage(message: { id: string; createdAt: Date | string }): ChatCursor {
  const date = message.createdAt instanceof Date ? message.createdAt : new Date(message.createdAt);
  return { id: message.id, createdAt: date.toISOString() };
}

export function parseChatCursor(cursor: unknown): { id: string; createdAt: Date } {
  if (!cursor || typeof cursor !== "object") throw new Error("Invalid message cursor");
  const value = cursor as Partial<ChatCursor>;
  if (typeof value.id !== "string" || !value.id || value.id.length > 200 || typeof value.createdAt !== "string") {
    throw new Error("Invalid message cursor");
  }
  const createdAt = new Date(value.createdAt);
  if (!Number.isFinite(createdAt.getTime())) throw new Error("Invalid message cursor");
  return { id: value.id, createdAt };
}

/** Input rows must be in database query order (51 rows maximum). */
export function splitChatPage<T>(rows: T[], direction: ChatPageDirection) {
  const messages = rows.slice(0, CHAT_PAGE_SIZE);
  if (direction !== "after") messages.reverse();
  return { messages, hasMore: rows.length > CHAT_PAGE_SIZE };
}

/** Merge a page at its appropriate edge. Empty/repeated polls keep the same reference. */
export function mergeChatPage<T extends { id: string }>(current: T[], page: T[], direction: "before" | "after"): T[] {
  if (page.length === 0) return current;
  const seen = new Set(current.map(message => message.id));
  const incoming = page.filter(message => {
    if (seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
  if (incoming.length === 0) return current;
  return direction === "before" ? [...incoming, ...current] : [...current, ...incoming];
}
