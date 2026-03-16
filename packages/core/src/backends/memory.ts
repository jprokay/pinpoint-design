import type {
  ReviewAdapter,
  PinComment,
  ChatMessage,
  ReviewEventListener,
} from "../types.js";

/**
 * In-memory backend adapter.
 * Useful for demos, testing, and static sites (read-only with initial data).
 */
export class MemoryAdapter implements ReviewAdapter {
  private comments: PinComment[];
  private chatMessages: ChatMessage[];
  private listeners: Set<ReviewEventListener> = new Set();

  constructor(
    initial?: { comments?: PinComment[]; chatMessages?: ChatMessage[] },
  ) {
    this.comments = initial?.comments ?? [];
    this.chatMessages = initial?.chatMessages ?? [];
  }

  async getComments(): Promise<PinComment[]> {
    return [...this.comments];
  }

  async addComment(
    input: Omit<PinComment, "id" | "createdAt">,
  ): Promise<PinComment> {
    const comment: PinComment = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.comments.push(comment);
    this.notify({ type: "comment:added", comment });
    return comment;
  }

  async updateComment(
    id: string,
    updates: Partial<PinComment>,
  ): Promise<PinComment> {
    const idx = this.comments.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error(`Comment ${id} not found`);
    this.comments[idx] = { ...this.comments[idx]!, ...updates };
    this.notify({ type: "comment:updated", comment: this.comments[idx]! });
    return this.comments[idx]!;
  }

  async deleteComment(id: string): Promise<void> {
    this.comments = this.comments.filter((c) => c.id !== id);
    this.notify({ type: "comment:deleted", commentId: id });
  }

  async getChatMessages(): Promise<ChatMessage[]> {
    return [...this.chatMessages];
  }

  async addChatMessage(
    input: Omit<ChatMessage, "id" | "createdAt">,
  ): Promise<ChatMessage> {
    const message: ChatMessage = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    this.chatMessages.push(message);
    this.notify({ type: "chat:added", message });
    return message;
  }

  subscribe(listener: ReviewEventListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify(event: Parameters<ReviewEventListener>[0]): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }
}
