import type {
  ReviewAdapter,
  PinComment,
  ChatMessage,
  ReviewEventListener,
} from "../types.js";

// ============================================================================
// Minimal Supabase types — no dependency on @supabase/supabase-js
// Users pass in their own client instance.
// ============================================================================

/** Minimal shape of a Supabase client. Works with any @supabase/supabase-js version. */
export interface SupabaseClient {
  from(table: string): SupabaseQueryBuilder;
  channel(name: string): SupabaseChannel;
  removeChannel(channel: SupabaseChannel): void;
}

interface SupabaseQueryBuilder {
  select(columns?: string): SupabaseFilterBuilder;
  insert(data: Record<string, unknown> | Record<string, unknown>[]): SupabaseFilterBuilder;
  update(data: Record<string, unknown>): SupabaseFilterBuilder;
  delete(): SupabaseFilterBuilder;
}

interface SupabaseFilterBuilder {
  eq(column: string, value: unknown): SupabaseFilterBuilder;
  order(column: string, opts?: { ascending?: boolean }): SupabaseFilterBuilder;
  select(columns?: string): SupabaseFilterBuilder;
  single(): SupabaseFilterBuilder;
  then<T>(resolve: (value: { data: T; error: unknown }) => void): void;
}

interface SupabaseChannel {
  on(
    event: string,
    filter: Record<string, unknown>,
    callback: (payload: { new: Record<string, unknown>; old: Record<string, unknown>; eventType: string }) => void,
  ): SupabaseChannel;
  subscribe(callback?: (status: string) => void): SupabaseChannel;
  unsubscribe(): void;
}

// ============================================================================
// Column mapping — Supabase uses snake_case, our types use camelCase
// ============================================================================

function toDbComment(c: Omit<PinComment, "id" | "createdAt">): Record<string, unknown> {
  return {
    screen: c.screen,
    x: c.x,
    y: c.y,
    selector: c.selector,
    element_text: c.elementText,
    text: c.text,
    author: c.author,
    resolved: c.resolved,
  };
}

function fromDbComment(row: Record<string, unknown>): PinComment {
  return {
    id: row.id as string,
    screen: row.screen as string,
    x: row.x as number,
    y: row.y as number,
    selector: row.selector as string,
    elementText: (row.element_text as string) ?? "",
    text: row.text as string,
    author: row.author as string,
    createdAt: row.created_at as string,
    resolved: row.resolved as boolean,
  };
}

function fromDbChat(row: Record<string, unknown>): ChatMessage {
  return {
    id: row.id as string,
    text: row.text as string,
    author: row.author as string,
    createdAt: row.created_at as string,
  };
}

// ============================================================================
// Adapter
// ============================================================================

export interface SupabaseAdapterOptions {
  /** Comments table name (default: "pinpoint_comments") */
  commentsTable?: string;
  /** Chat table name (default: "pinpoint_chat") */
  chatTable?: string;
}

/**
 * Supabase backend adapter with real-time subscriptions.
 *
 * Usage:
 *   import { createClient } from '@supabase/supabase-js'
 *   import { Pinpoint, SupabaseAdapter } from 'pinpoint'
 *
 *   const supabase = createClient(url, anonKey)
 *   const pp = new Pinpoint({
 *     backend: new SupabaseAdapter(supabase)
 *   })
 */
export class SupabaseAdapter implements ReviewAdapter {
  private commentsTable: string;
  private chatTable: string;
  private channel: SupabaseChannel | null = null;

  constructor(
    private client: SupabaseClient,
    options: SupabaseAdapterOptions = {},
  ) {
    this.commentsTable = options.commentsTable ?? "pinpoint_comments";
    this.chatTable = options.chatTable ?? "pinpoint_chat";
  }

  // ---- Comments ----

  async getComments(): Promise<PinComment[]> {
    const { data, error } = await resolve<Record<string, unknown>[]>(
      this.client
        .from(this.commentsTable)
        .select("*")
        .order("created_at", { ascending: true }),
    );
    if (error) throw new Error(`Failed to fetch comments: ${String(error)}`);
    return (data ?? []).map(fromDbComment);
  }

  async addComment(
    input: Omit<PinComment, "id" | "createdAt">,
  ): Promise<PinComment> {
    const { data, error } = await resolve<Record<string, unknown>>(
      this.client
        .from(this.commentsTable)
        .insert(toDbComment(input))
        .select("*")
        .single(),
    );
    if (error) throw new Error(`Failed to add comment: ${String(error)}`);
    return fromDbComment(data!);
  }

  async updateComment(
    id: string,
    updates: Partial<PinComment>,
  ): Promise<PinComment> {
    const dbUpdates: Record<string, unknown> = {};
    if (updates.resolved !== undefined) dbUpdates.resolved = updates.resolved;
    if (updates.text !== undefined) dbUpdates.text = updates.text;
    if (updates.author !== undefined) dbUpdates.author = updates.author;

    const { data, error } = await resolve<Record<string, unknown>>(
      this.client
        .from(this.commentsTable)
        .update(dbUpdates)
        .eq("id", id)
        .select("*")
        .single(),
    );
    if (error) throw new Error(`Failed to update comment: ${String(error)}`);
    return fromDbComment(data!);
  }

  async deleteComment(id: string): Promise<void> {
    const { error } = await resolve(
      this.client.from(this.commentsTable).delete().eq("id", id),
    );
    if (error) throw new Error(`Failed to delete comment: ${String(error)}`);
  }

  // ---- Chat ----

  async getChatMessages(): Promise<ChatMessage[]> {
    const { data, error } = await resolve<Record<string, unknown>[]>(
      this.client
        .from(this.chatTable)
        .select("*")
        .order("created_at", { ascending: true }),
    );
    if (error) throw new Error(`Failed to fetch chat: ${String(error)}`);
    return (data ?? []).map(fromDbChat);
  }

  async addChatMessage(
    input: Omit<ChatMessage, "id" | "createdAt">,
  ): Promise<ChatMessage> {
    const { data, error } = await resolve<Record<string, unknown>>(
      this.client
        .from(this.chatTable)
        .insert({ text: input.text, author: input.author })
        .select("*")
        .single(),
    );
    if (error) throw new Error(`Failed to add chat message: ${String(error)}`);
    return fromDbChat(data!);
  }

  // ---- Real-time ----

  subscribe(listener: ReviewEventListener): () => void {
    this.channel = this.client
      .channel("pinpoint-realtime")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: this.commentsTable },
        (payload) => {
          listener({ type: "comment:added", comment: fromDbComment(payload.new) });
        },
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: this.commentsTable },
        (payload) => {
          listener({ type: "comment:updated", comment: fromDbComment(payload.new) });
        },
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: this.commentsTable },
        (payload) => {
          listener({ type: "comment:deleted", commentId: payload.old.id as string });
        },
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: this.chatTable },
        (payload) => {
          listener({ type: "chat:added", message: fromDbChat(payload.new) });
        },
      )
      .subscribe();

    return () => {
      if (this.channel) {
        this.client.removeChannel(this.channel);
        this.channel = null;
      }
    };
  }
}

// ============================================================================
// Helper — turn Supabase's thenable into a proper Promise
// ============================================================================

function resolve<T>(builder: SupabaseFilterBuilder): Promise<{ data: T | null; error: unknown }> {
  return new Promise((res) => {
    builder.then((result: { data: T; error: unknown }) => {
      res(result as { data: T | null; error: unknown });
    });
  });
}
