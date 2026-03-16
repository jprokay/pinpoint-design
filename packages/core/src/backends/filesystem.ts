import type {
  ReviewAdapter,
  PinComment,
  ChatMessage,
} from "../types.js";

/**
 * Filesystem backend adapter.
 * Talks to a REST API (served by the Vite plugin or any compatible server)
 * that persists data to .review/ JSON files.
 */
export class FilesystemAdapter implements ReviewAdapter {
  private endpoint: string;

  constructor(endpoint = "/api/review") {
    this.endpoint = endpoint.replace(/\/$/, "");
  }

  async getComments(): Promise<PinComment[]> {
    const res = await fetch(`${this.endpoint}/comments`);
    if (!res.ok) throw new Error(`Failed to fetch comments: ${res.status}`);
    return res.json() as Promise<PinComment[]>;
  }

  async addComment(
    input: Omit<PinComment, "id" | "createdAt">,
  ): Promise<PinComment> {
    const res = await fetch(`${this.endpoint}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(`Failed to add comment: ${res.status}`);
    return res.json() as Promise<PinComment>;
  }

  async updateComment(
    id: string,
    updates: Partial<PinComment>,
  ): Promise<PinComment> {
    const res = await fetch(`${this.endpoint}/comments/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });
    if (!res.ok) throw new Error(`Failed to update comment: ${res.status}`);
    return res.json() as Promise<PinComment>;
  }

  async deleteComment(id: string): Promise<void> {
    const res = await fetch(`${this.endpoint}/comments/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) throw new Error(`Failed to delete comment: ${res.status}`);
  }

  async getChatMessages(): Promise<ChatMessage[]> {
    const res = await fetch(`${this.endpoint}/chat`);
    if (!res.ok) throw new Error(`Failed to fetch chat: ${res.status}`);
    return res.json() as Promise<ChatMessage[]>;
  }

  async addChatMessage(
    input: Omit<ChatMessage, "id" | "createdAt">,
  ): Promise<ChatMessage> {
    const res = await fetch(`${this.endpoint}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(`Failed to add chat message: ${res.status}`);
    return res.json() as Promise<ChatMessage>;
  }
}
