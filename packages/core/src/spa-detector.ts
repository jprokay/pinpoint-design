/**
 * SPA route change detector.
 *
 * Detects client-side navigation by:
 * 1. Monkey-patching history.pushState / replaceState
 * 2. Listening for popstate (back/forward)
 * 3. Listening for hashchange
 * 4. MutationObserver fallback (debounced) for frameworks that bypass History API
 */
export class SPADetector {
  private callbacks = new Set<(path: string) => void>();
  private currentPath: string;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private observer: MutationObserver | null = null;
  private cleanups: Array<() => void> = [];

  constructor() {
    this.currentPath = location.pathname;
    this.setupHistoryPatches();
    this.setupEventListeners();
    this.setupMutationObserver();
  }

  /** Get the current route path */
  get path(): string {
    return this.currentPath;
  }

  /** Register a callback for route changes. Returns unsubscribe function. */
  onChange(callback: (path: string) => void): () => void {
    this.callbacks.add(callback);
    return () => this.callbacks.delete(callback);
  }

  /** Stop observing and clean up all patches */
  destroy(): void {
    for (const cleanup of this.cleanups) cleanup();
    this.cleanups = [];
    this.observer?.disconnect();
    this.observer = null;
    this.callbacks.clear();
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
  }

  private setupHistoryPatches(): void {
    const originalPushState = history.pushState.bind(history);
    const originalReplaceState = history.replaceState.bind(history);

    history.pushState = (...args: Parameters<typeof history.pushState>) => {
      originalPushState(...args);
      this.check();
    };

    history.replaceState = (
      ...args: Parameters<typeof history.replaceState>
    ) => {
      originalReplaceState(...args);
      this.check();
    };

    this.cleanups.push(() => {
      history.pushState = originalPushState;
      history.replaceState = originalReplaceState;
    });
  }

  private setupEventListeners(): void {
    const handler = () => this.check();

    window.addEventListener("popstate", handler);
    window.addEventListener("hashchange", handler);

    this.cleanups.push(() => {
      window.removeEventListener("popstate", handler);
      window.removeEventListener("hashchange", handler);
    });
  }

  private setupMutationObserver(): void {
    this.observer = new MutationObserver(() => {
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => this.check(), 150);
    });

    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  private check(): void {
    const newPath = location.pathname;
    if (newPath !== this.currentPath) {
      this.currentPath = newPath;
      for (const cb of this.callbacks) cb(newPath);
    }
  }
}
