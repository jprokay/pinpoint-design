// ============================================================================
// Data Model — The contract between humans and AI agents
// ============================================================================

/** A pinned comment attached to a UI element */
export interface PinComment {
  id: string;
  screen: string;
  x: number;
  y: number;
  selector: string;
  elementText: string;
  text: string;
  author: string;
  createdAt: string;
  resolved: boolean;
}

/** A general chat message */
export interface ChatMessage {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

// ============================================================================
// Backend Adapter Interface
// ============================================================================

/** Real-time event types from a backend */
export type ReviewEvent =
  | { type: "comment:added"; comment: PinComment }
  | { type: "comment:updated"; comment: PinComment }
  | { type: "comment:deleted"; commentId: string }
  | { type: "chat:added"; message: ChatMessage };

/** Listener for real-time backend events */
export type ReviewEventListener = (event: ReviewEvent) => void;

/**
 * Backend adapter interface.
 *
 * Implement this to connect Pinpoint to any storage system.
 * The filesystem and memory adapters are built-in.
 */
export interface ReviewAdapter {
  // Comments
  getComments(): Promise<PinComment[]>;
  addComment(
    comment: Omit<PinComment, "id" | "createdAt">,
  ): Promise<PinComment>;
  updateComment(
    id: string,
    updates: Partial<PinComment>,
  ): Promise<PinComment>;
  deleteComment(id: string): Promise<void>;

  // Chat
  getChatMessages(): Promise<ChatMessage[]>;
  addChatMessage(
    message: Omit<ChatMessage, "id" | "createdAt">,
  ): Promise<ChatMessage>;

  // Real-time (optional) — return unsubscribe function
  subscribe?(listener: ReviewEventListener): () => void;
}

// ============================================================================
// Configuration
// ============================================================================

/** Theme overrides — all optional, falls back to preset */
export interface ThemeOverrides {
  primary?: string;
  background?: string;
  surface?: string;
  text?: string;
  textMuted?: string;
  border?: string;
  pinColor?: string;
  font?: string;
}

/** Full Pinpoint configuration */
export interface PinpointConfig {
  /** Backend adapter instance, or shorthand name */
  backend?: ReviewAdapter | "filesystem" | "memory";

  /** REST API endpoint for filesystem backend (default: "/api/review") */
  endpoint?: string;

  /** Author name for comments */
  author?: string;

  /** Persist author name in localStorage (default: true) */
  persistAuthor?: boolean;

  /** Theme preset or overrides */
  theme?: "dark" | "light" | "auto" | ThemeOverrides;

  /** Toolbar position (default: "bottom-left") */
  position?: "bottom-left" | "bottom-right" | "top-left" | "top-right";

  /** Auto-detect SPA route changes (default: true) */
  detectRoutes?: boolean;
}
