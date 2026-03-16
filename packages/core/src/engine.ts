import type {
  PinpointConfig,
  PinComment,
  ChatMessage,
  ReviewAdapter,
} from "./types.js";
import { FilesystemAdapter } from "./backends/filesystem.js";
import { MemoryAdapter } from "./backends/memory.js";
import { Overlay } from "./ui/overlay.js";
import { resolveTheme } from "./ui/themes.js";
import { SPADetector } from "./spa-detector.js";

/**
 * Pinpoint — the main engine.
 *
 * Usage:
 *   const pp = new Pinpoint({ author: 'Julian' })
 *   await pp.init()
 *   // ...later
 *   pp.destroy()
 */
export class Pinpoint {
  private config: Required<
    Pick<PinpointConfig, "persistAuthor" | "position" | "detectRoutes">
  > &
    PinpointConfig;
  private adapter!: ReviewAdapter;
  private overlay!: Overlay;
  private spaDetector: SPADetector | null = null;
  private unsubBackend: (() => void) | null = null;

  // State
  private comments: PinComment[] = [];
  private chatMessages: ChatMessage[] = [];
  private author = "";
  private isReviewMode = false;
  private isChatOpen = false;
  private initialized = false;

  constructor(config: PinpointConfig = {}) {
    this.config = {
      persistAuthor: true,
      position: "bottom-left",
      detectRoutes: true,
      ...config,
    };
  }

  /** Initialize the overlay, load data, attach to DOM */
  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;

    // Resolve backend adapter
    this.adapter = this.resolveAdapter();

    // Resolve author
    this.author = this.config.author ?? "";
    if (!this.author && this.config.persistAuthor) {
      this.author = localStorage.getItem("pinpoint-author") ?? "";
    }

    // Build overlay
    const theme = resolveTheme(this.config.theme);
    this.overlay = new Overlay(
      {
        onToggleReview: () => this.toggleReviewMode(),
        onToggleChat: () => this.toggleChat(),
        onSetAuthor: (name) => this.setAuthor(name),
        onAddComment: (data) => this.addComment(data),
        onResolveComment: (id) => this.resolveComment(id),
        onDeleteComment: (id) => this.deleteComment(id),
        onResolveAll: () => this.resolveAll(),
        onChatMessage: (text) => this.addChatMessage(text),
      },
      theme,
      this.config.position!,
    );

    this.overlay.setAuthor(this.author);

    // SPA route detection
    if (this.config.detectRoutes) {
      this.spaDetector = new SPADetector();
      this.overlay.setScreen(this.spaDetector.path);
      this.spaDetector.onChange((path) => this.overlay.setScreen(path));
    } else {
      this.overlay.setScreen(location.pathname);
    }

    // Subscribe to real-time events if supported
    if (this.adapter.subscribe) {
      this.unsubBackend = this.adapter.subscribe((event) => {
        if (event.type === "comment:added" || event.type === "comment:updated" || event.type === "comment:deleted") {
          this.loadComments();
        } else if (event.type === "chat:added") {
          this.loadChat();
        }
      });
    }

    // Initial data load
    await Promise.all([this.loadComments(), this.loadChat()]);
  }

  /** Remove overlay and clean up all listeners */
  destroy(): void {
    if (!this.initialized) return;
    this.overlay.destroy();
    this.spaDetector?.destroy();
    this.unsubBackend?.();
    this.initialized = false;
  }

  // ---------- Public API ----------

  toggleReviewMode(): void {
    this.isReviewMode = !this.isReviewMode;
    this.overlay.setReviewMode(this.isReviewMode);
  }

  enterReviewMode(): void {
    this.isReviewMode = true;
    this.overlay.setReviewMode(true);
  }

  exitReviewMode(): void {
    this.isReviewMode = false;
    this.overlay.setReviewMode(false);
  }

  toggleChat(): void {
    this.isChatOpen = !this.isChatOpen;
    this.overlay.setChatOpen(this.isChatOpen);
  }

  setAuthor(name: string): void {
    this.author = name;
    if (this.config.persistAuthor) {
      localStorage.setItem("pinpoint-author", name);
    }
    this.overlay.setAuthor(name);
  }

  getComments(): PinComment[] {
    return [...this.comments];
  }

  getChatMessages(): ChatMessage[] {
    return [...this.chatMessages];
  }

  // ---------- Data Operations ----------

  private async loadComments(): Promise<void> {
    try {
      this.comments = await this.adapter.getComments();
      this.overlay.updateComments(this.comments);
    } catch (e) {
      console.error("[pinpoint] Failed to load comments:", e);
    }
  }

  private async loadChat(): Promise<void> {
    try {
      this.chatMessages = await this.adapter.getChatMessages();
      this.overlay.updateChatMessages(this.chatMessages);
    } catch (e) {
      console.error("[pinpoint] Failed to load chat:", e);
    }
  }

  private async addComment(data: {
    screen: string;
    x: number;
    y: number;
    selector: string;
    elementText: string;
    text: string;
  }): Promise<void> {
    try {
      await this.adapter.addComment({
        ...data,
        author: this.author || "Anonymous",
        resolved: false,
      });
      await this.loadComments();
    } catch (e) {
      console.error("[pinpoint] Failed to add comment:", e);
    }
  }

  private async resolveComment(id: string): Promise<void> {
    try {
      await this.adapter.updateComment(id, { resolved: true });
      await this.loadComments();
    } catch (e) {
      console.error("[pinpoint] Failed to resolve comment:", e);
    }
  }

  private async deleteComment(id: string): Promise<void> {
    try {
      await this.adapter.deleteComment(id);
      await this.loadComments();
    } catch (e) {
      console.error("[pinpoint] Failed to delete comment:", e);
    }
  }

  private async resolveAll(): Promise<void> {
    try {
      const active = this.comments.filter((c) => !c.resolved);
      await Promise.all(
        active.map((c) => this.adapter.updateComment(c.id, { resolved: true })),
      );
      await this.loadComments();
    } catch (e) {
      console.error("[pinpoint] Failed to resolve all:", e);
    }
  }

  private async addChatMessage(text: string): Promise<void> {
    try {
      await this.adapter.addChatMessage({
        text,
        author: this.author || "Anonymous",
      });
      await this.loadChat();
    } catch (e) {
      console.error("[pinpoint] Failed to send chat message:", e);
    }
  }

  // ---------- Adapter Resolution ----------

  private resolveAdapter(): ReviewAdapter {
    const { backend, endpoint } = this.config;

    if (!backend || backend === "filesystem") {
      return new FilesystemAdapter(endpoint);
    }
    if (backend === "memory") {
      return new MemoryAdapter();
    }
    // Custom adapter instance
    return backend;
  }
}
