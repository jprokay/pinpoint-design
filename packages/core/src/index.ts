// ============================================================================
// Pinpoint — Like Figma comments, but for any web app.
// ============================================================================

export { Pinpoint } from "./engine.js";
export { FilesystemAdapter } from "./backends/filesystem.js";
export { MemoryAdapter } from "./backends/memory.js";
export { SupabaseAdapter } from "./backends/supabase.js";
export type { SupabaseClient, SupabaseAdapterOptions } from "./backends/supabase.js";

export type {
  PinComment,
  ChatMessage,
  ReviewAdapter,
  ReviewEvent,
  ReviewEventListener,
  PinpointConfig,
  ThemeOverrides,
} from "./types.js";

// ============================================================================
// Script tag auto-initialization
//
// When loaded via <script src="pinpoint.iife.js">, reads data-* attributes
// from the script tag and auto-initializes.
//
//   <script src="pinpoint.iife.js"
//           data-endpoint="/api/review"
//           data-author="Julian"
//           data-theme="dark"
//           data-position="bottom-left">
//   </script>
// ============================================================================

import { Pinpoint } from "./engine.js";

function autoInit(): void {
  // Find our script tag
  const script =
    document.currentScript ??
    document.querySelector("script[src*='pinpoint']");
  if (!script) return;

  // Only auto-init if data attributes are present (or no config at all = use defaults)
  const endpoint = script.getAttribute("data-endpoint");
  const author = script.getAttribute("data-author");
  const theme = script.getAttribute("data-theme") as
    | "dark"
    | "light"
    | "auto"
    | null;
  const position = script.getAttribute("data-position") as
    | "bottom-left"
    | "bottom-right"
    | "top-left"
    | "top-right"
    | null;

  const pp = new Pinpoint({
    endpoint: endpoint ?? undefined,
    author: author ?? undefined,
    theme: theme ?? undefined,
    position: position ?? undefined,
    backend: endpoint ? "filesystem" : "memory",
  });

  pp.init().catch((e) =>
    console.error("[pinpoint] Auto-init failed:", e),
  );

  // Expose globally for console access
  (window as unknown as Record<string, unknown>).__PINPOINT__ = pp;
}

// Auto-init when DOM is ready (only in IIFE context / browser)
if (typeof window !== "undefined" && typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoInit);
  } else {
    autoInit();
  }
}
