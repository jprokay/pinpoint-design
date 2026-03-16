import type { PinComment, ChatMessage } from "../types.js";
import type { ResolvedTheme } from "./themes.js";
import { themeToCSS } from "./themes.js";
import { STYLES } from "./styles.js";

// ============================================================================
// Callbacks the overlay fires back to the engine
// ============================================================================
export interface OverlayCallbacks {
  onToggleReview(): void;
  onToggleChat(): void;
  onSetAuthor(name: string): void;
  onAddComment(data: {
    screen: string;
    x: number;
    y: number;
    selector: string;
    elementText: string;
    text: string;
  }): void;
  onResolveComment(id: string): void;
  onDeleteComment(id: string): void;
  onResolveAll(): void;
  onChatMessage(text: string): void;
}

/** Get a CSS selector for an element (best-effort, max 3 levels) */
function getSelector(el: HTMLElement): string {
  if (el.id) return `#${el.id}`;
  const parts: string[] = [];
  let current: HTMLElement | null = el;
  for (let depth = 0; depth < 3 && current && current !== document.body; depth++) {
    let part = current.tagName.toLowerCase();
    if (current.id) {
      parts.unshift(`#${current.id}`);
      break;
    }
    if (current.className && typeof current.className === "string") {
      const classes = current.className
        .split(/\s+/)
        .filter((c) => c && !c.startsWith("pp-"))
        .slice(0, 2);
      if (classes.length) part += `.${classes.join(".")}`;
    }
    parts.unshift(part);
    current = current.parentElement;
  }
  return parts.join(" > ");
}

// ============================================================================
// Overlay — manages all Shadow DOM UI
// ============================================================================
export class Overlay {
  private host: HTMLElement;
  private shadow: ShadowRoot;
  private toolbar!: HTMLElement;
  private banner: HTMLElement | null = null;
  private pinLayer!: HTMLElement;
  private chatPanel: HTMLElement | null = null;
  private inputBubble: HTMLElement | null = null;

  // State
  private isReviewMode = false;
  private isChatOpen = false;
  private selectedPinId: string | null = null;
  private author = "";
  private comments: PinComment[] = [];
  private chatMessages: ChatMessage[] = [];
  private screen = "";
  private position: string;

  // Click handler reference for cleanup
  private documentClickHandler: ((e: MouseEvent) => void) | null = null;
  private escHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(
    private callbacks: OverlayCallbacks,
    theme: ResolvedTheme,
    position: string,
  ) {
    this.position = position;

    // Create shadow host
    this.host = document.createElement("div");
    this.host.setAttribute("data-pinpoint", "");
    this.host.style.cssText =
      "position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:2147483647;";

    // Closed shadow — no outside access
    this.shadow = this.host.attachShadow({ mode: "closed" });

    // Inject styles
    const style = document.createElement("style");
    style.textContent = `:host { ${themeToCSS(theme)} }\n${STYLES}`;
    this.shadow.appendChild(style);

    // Build fixed UI
    this.buildToolbar();
    this.buildPinLayer();

    // Keyboard handler
    this.escHandler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (this.inputBubble) {
          this.clearInput();
        } else if (this.selectedPinId) {
          this.selectedPinId = null;
          this.renderPins();
        } else if (this.isReviewMode) {
          this.callbacks.onToggleReview();
        }
      }
    };
    window.addEventListener("keydown", this.escHandler);

    document.body.appendChild(this.host);
  }

  // ---------- Public API ----------

  setReviewMode(active: boolean): void {
    this.isReviewMode = active;
    this.updateToolbarState();
    this.updateBanner();
    this.updateDocumentCursor();

    if (active) {
      this.attachDocumentClick();
    } else {
      this.detachDocumentClick();
      this.clearInput();
      this.selectedPinId = null;
    }
    this.renderPins();
  }

  setChatOpen(open: boolean): void {
    this.isChatOpen = open;
    this.updateToolbarState();
    if (open) {
      this.renderChat();
    } else if (this.chatPanel) {
      this.chatPanel.remove();
      this.chatPanel = null;
    }
  }

  setAuthor(name: string): void {
    this.author = name;
    this.updateToolbarState();
  }

  setScreen(screen: string): void {
    this.screen = screen;
    this.selectedPinId = null;
    this.clearInput();
    this.renderPins();
    this.updateBanner();
  }

  updateComments(comments: PinComment[]): void {
    this.comments = comments;
    this.renderPins();
    this.updateToolbarState();
    this.updateBanner();
  }

  updateChatMessages(messages: ChatMessage[]): void {
    this.chatMessages = messages;
    if (this.isChatOpen) this.renderChat();
  }

  destroy(): void {
    this.detachDocumentClick();
    if (this.escHandler) window.removeEventListener("keydown", this.escHandler);
    document.body.classList.remove("pp-review-active");
    this.host.remove();
  }

  // ---------- Toolbar ----------

  private buildToolbar(): void {
    this.toolbar = document.createElement("div");
    this.toolbar.className = `pp-toolbar pp-toolbar--${this.position}`;
    this.toolbar.innerHTML = `
      <button class="pp-btn" data-pp="toggle-review" title="Toggle review mode">📌</button>
      <button class="pp-btn" data-pp="toggle-chat" title="Toggle chat">💬</button>
      <span class="pp-author" data-pp="set-author"></span>
      <span class="pp-badge" style="display:none"></span>
      <button class="pp-btn pp-btn--resolve-all" data-pp="resolve-all" title="Resolve all" style="display:none">✓</button>
    `;

    this.toolbar.addEventListener("click", (e) => {
      const target = (e.target as HTMLElement).closest("[data-pp]") as HTMLElement | null;
      if (!target) return;
      const action = target.dataset["pp"];
      if (action === "toggle-review") this.callbacks.onToggleReview();
      else if (action === "toggle-chat") this.callbacks.onToggleChat();
      else if (action === "set-author") this.showAuthorPrompt();
      else if (action === "resolve-all") this.callbacks.onResolveAll();
    });

    this.shadow.appendChild(this.toolbar);
  }

  private updateToolbarState(): void {
    const reviewBtn = this.toolbar.querySelector('[data-pp="toggle-review"]')!;
    reviewBtn.classList.toggle("pp-btn--active", this.isReviewMode);
    reviewBtn.textContent = this.isReviewMode ? "✕" : "📌";

    const chatBtn = this.toolbar.querySelector('[data-pp="toggle-chat"]')!;
    chatBtn.classList.toggle("pp-btn--active", this.isChatOpen);

    const authorSpan = this.toolbar.querySelector(".pp-author") as HTMLElement;
    authorSpan.textContent = this.author || "👤";

    const active = this.comments.filter((c) => !c.resolved);
    const badge = this.toolbar.querySelector(".pp-badge") as HTMLElement;
    const resolveBtn = this.toolbar.querySelector('[data-pp="resolve-all"]') as HTMLElement;
    if (active.length > 0) {
      badge.textContent = String(active.length);
      badge.style.display = "flex";
      resolveBtn.style.display = "flex";
    } else {
      badge.style.display = "none";
      resolveBtn.style.display = "none";
    }
  }

  private showAuthorPrompt(): void {
    // Remove existing prompt
    this.toolbar.querySelector(".pp-author-prompt")?.remove();

    const prompt = document.createElement("div");
    prompt.className = "pp-author-prompt";
    prompt.innerHTML = `
      <label>Your name:</label>
      <input type="text" value="${this.author}" placeholder="Enter your name" />
      <button>Set</button>
    `;

    const input = prompt.querySelector("input")!;
    const btn = prompt.querySelector("button")!;

    const submit = () => {
      const name = input.value.trim();
      if (name) {
        this.callbacks.onSetAuthor(name);
        prompt.remove();
      }
    };

    btn.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
      if (e.key === "Escape") prompt.remove();
    });

    this.toolbar.appendChild(prompt);
    input.focus();
  }

  // ---------- Banner ----------

  private updateBanner(): void {
    if (this.isReviewMode) {
      const screenComments = this.comments.filter(
        (c) => c.screen === this.screen && !c.resolved,
      );
      const resolved = this.comments.filter(
        (c) => c.screen === this.screen && c.resolved,
      ).length;

      if (!this.banner) {
        this.banner = document.createElement("div");
        this.banner.className = "pp-banner";
        this.shadow.appendChild(this.banner);
      }

      let text = `📌 ${screenComments.length} comment${screenComments.length !== 1 ? "s" : ""} on this screen`;
      if (resolved > 0) text += ` · ${resolved} resolved`;
      text += " · Click anywhere to comment";
      this.banner.textContent = text;
    } else if (this.banner) {
      this.banner.remove();
      this.banner = null;
    }
  }

  // ---------- Pins ----------

  private buildPinLayer(): void {
    this.pinLayer = document.createElement("div");
    this.pinLayer.className = "pp-pins";
    this.shadow.appendChild(this.pinLayer);
  }

  private renderPins(): void {
    this.pinLayer.innerHTML = "";

    if (!this.isReviewMode) return;

    const screenComments = this.comments.filter(
      (c) => c.screen === this.screen && !c.resolved,
    );

    screenComments.forEach((comment, i) => {
      const pin = document.createElement("div");
      pin.className = `pp-pin ${this.selectedPinId === comment.id ? "pp-pin--selected" : ""}`;
      pin.style.left = `${comment.x}%`;
      pin.style.top = `${comment.y}px`;

      let html = `<span class="pp-pin__dot">${i + 1}</span>`;

      if (this.selectedPinId === comment.id) {
        html += this.renderPopover(comment);
      }

      pin.innerHTML = html;

      pin.addEventListener("click", (e) => {
        e.stopPropagation();
        this.selectedPinId = this.selectedPinId === comment.id ? null : comment.id;
        this.clearInput();
        this.renderPins();
      });

      // Popover action buttons
      if (this.selectedPinId === comment.id) {
        pin.querySelector('[data-pp="resolve"]')?.addEventListener("click", (e) => {
          e.stopPropagation();
          this.callbacks.onResolveComment(comment.id);
          this.selectedPinId = null;
        });
        pin.querySelector('[data-pp="delete"]')?.addEventListener("click", (e) => {
          e.stopPropagation();
          this.callbacks.onDeleteComment(comment.id);
          this.selectedPinId = null;
        });
      }

      this.pinLayer.appendChild(pin);
    });

    // Re-append input bubble if exists
    if (this.inputBubble) {
      this.pinLayer.appendChild(this.inputBubble);
    }
  }

  private renderPopover(comment: PinComment): string {
    const time = new Date(comment.createdAt).toLocaleString();
    const ctx = comment.elementText
      ? `<div class="pp-popover__context">Near: "${comment.elementText.slice(0, 60)}${comment.elementText.length > 60 ? "…" : ""}"</div>`
      : "";
    const sel = comment.selector
      ? `<code class="pp-popover__selector">${comment.selector}</code>`
      : "";

    return `
      <div class="pp-popover">
        <div class="pp-popover__header">
          <strong>${comment.author}</strong>
          <span>${time}</span>
        </div>
        <p class="pp-popover__text">${comment.text}</p>
        ${sel}${ctx}
        <div class="pp-popover__actions">
          <button data-pp="resolve">✓ Resolve</button>
          <button data-pp="delete">✕ Delete</button>
        </div>
      </div>
    `;
  }

  // ---------- Comment Input ----------

  private attachDocumentClick(): void {
    this.documentClickHandler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;

      // Ignore clicks inside shadow host
      if (target.closest("[data-pinpoint]")) return;

      e.preventDefault();
      e.stopPropagation();

      const x = (e.clientX / window.innerWidth) * 100;
      const y = e.clientY + window.scrollY;
      const selector = getSelector(target);
      const elementText = (target.textContent ?? "").slice(0, 100).trim();

      this.selectedPinId = null;
      this.showInput(x, y, selector, elementText);
    };

    window.addEventListener("click", this.documentClickHandler, true);
  }

  private detachDocumentClick(): void {
    if (this.documentClickHandler) {
      window.removeEventListener("click", this.documentClickHandler, true);
      this.documentClickHandler = null;
    }
  }

  private showInput(
    x: number,
    y: number,
    selector: string,
    elementText: string,
  ): void {
    this.clearInput();

    this.inputBubble = document.createElement("div");
    this.inputBubble.className = "pp-input";
    this.inputBubble.style.left = `${x}%`;
    this.inputBubble.style.top = `${y}px`;

    this.inputBubble.innerHTML = `
      <div class="pp-pin pp-pin--new"><span class="pp-pin__dot">+</span></div>
      <div class="pp-input__form">
        <textarea rows="3" placeholder="Leave a comment…"></textarea>
        <div class="pp-input__actions">
          <button data-pp="cancel">Cancel</button>
          <button class="pp-input__submit" data-pp="submit" disabled>Comment</button>
        </div>
      </div>
    `;

    const textarea = this.inputBubble.querySelector("textarea")!;
    const submitBtn = this.inputBubble.querySelector('[data-pp="submit"]') as HTMLButtonElement;

    textarea.addEventListener("input", () => {
      submitBtn.disabled = !textarea.value.trim();
    });

    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        if (textarea.value.trim()) submit();
      }
    });

    const submit = () => {
      if (!this.author) {
        this.showAuthorPrompt();
        return;
      }
      this.callbacks.onAddComment({
        screen: this.screen,
        x,
        y,
        selector,
        elementText,
        text: textarea.value.trim(),
      });
      this.clearInput();
    };

    this.inputBubble.querySelector('[data-pp="cancel"]')!.addEventListener("click", (e) => {
      e.stopPropagation();
      this.clearInput();
    });

    this.inputBubble.querySelector('[data-pp="submit"]')!.addEventListener("click", (e) => {
      e.stopPropagation();
      submit();
    });

    // Stop clicks inside the bubble from placing new pins
    this.inputBubble.addEventListener("click", (e) => e.stopPropagation());

    this.pinLayer.appendChild(this.inputBubble);
    textarea.focus();
  }

  private clearInput(): void {
    if (this.inputBubble) {
      this.inputBubble.remove();
      this.inputBubble = null;
    }
  }

  // ---------- Chat ----------

  private renderChat(): void {
    if (this.chatPanel) this.chatPanel.remove();

    this.chatPanel = document.createElement("div");
    this.chatPanel.className = "pp-chat";

    let messagesHtml = "";
    if (this.chatMessages.length === 0) {
      messagesHtml = `<div class="pp-chat__empty"><p>No messages yet.</p><p>Share feedback about the app — the agent reads this.</p></div>`;
    } else {
      messagesHtml = this.chatMessages
        .map(
          (m) => `
        <div class="pp-chat__msg">
          <div class="pp-chat__msg-header">
            <strong>${m.author}</strong>
            <span>${new Date(m.createdAt).toLocaleString()}</span>
          </div>
          <p>${m.text}</p>
        </div>
      `,
        )
        .join("");
    }

    this.chatPanel.innerHTML = `
      <div class="pp-chat__header">
        <h3>💬 Project Chat</h3>
        <p class="pp-chat__subtitle">Share feedback. The agent reads this to iterate on designs.</p>
        <button class="pp-chat__close" data-pp="close-chat">✕</button>
      </div>
      <div class="pp-chat__messages">${messagesHtml}</div>
      <div class="pp-chat__input-area">
        <textarea rows="2" placeholder="${this.author ? "Type a message…" : "Set your name first"}" ${!this.author ? "disabled" : ""}></textarea>
        <button ${!this.author ? "disabled" : ""}>Send</button>
      </div>
    `;

    // Close
    this.chatPanel.querySelector('[data-pp="close-chat"]')!.addEventListener("click", () => {
      this.callbacks.onToggleChat();
    });

    // Send
    const textarea = this.chatPanel.querySelector(".pp-chat__input-area textarea") as HTMLTextAreaElement;
    const sendBtn = this.chatPanel.querySelector(".pp-chat__input-area button")!;

    const send = () => {
      const text = textarea.value.trim();
      if (!text || !this.author) return;
      this.callbacks.onChatMessage(text);
      textarea.value = "";
    };

    sendBtn.addEventListener("click", send);
    textarea.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        send();
      }
    });

    // Stop clicks from placing pins
    this.chatPanel.addEventListener("click", (e) => e.stopPropagation());

    this.shadow.appendChild(this.chatPanel);

    // Scroll to bottom
    const msgContainer = this.chatPanel.querySelector(".pp-chat__messages")!;
    msgContainer.scrollTop = msgContainer.scrollHeight;
  }

  // ---------- Cursor ----------

  private updateDocumentCursor(): void {
    if (this.isReviewMode) {
      document.body.classList.add("pp-review-active");
      // Inject global cursor style if not present
      if (!document.getElementById("pp-global-style")) {
        const s = document.createElement("style");
        s.id = "pp-global-style";
        s.textContent = `body.pp-review-active, body.pp-review-active * { cursor: crosshair !important; }`;
        document.head.appendChild(s);
      }
    } else {
      document.body.classList.remove("pp-review-active");
    }
  }
}
