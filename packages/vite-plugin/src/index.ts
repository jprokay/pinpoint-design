import type { Plugin, IndexHtmlTransformResult } from "vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import fs from "node:fs";
import path from "node:path";

// ============================================================================
// Types
// ============================================================================

export interface PinpointPluginOptions {
  /** Enable the overlay (default: true in dev, false in build) */
  enable?: boolean;
  /** REST API endpoint prefix (default: "/api/review") */
  endpoint?: string;
  /** Default author name */
  author?: string;
  /** Theme preset (default: "dark") */
  theme?: "dark" | "light" | "auto";
  /** Toolbar position (default: "bottom-left") */
  position?: "bottom-left" | "bottom-right" | "top-left" | "top-right";
  /** Directory for review data (default: ".review") */
  reviewDir?: string;
}

// ============================================================================
// Helpers
// ============================================================================

function parseBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", (chunk: Buffer) => {
      body += chunk.toString();
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(body) as Record<string, unknown>);
      } catch {
        resolve({});
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, data: unknown, status = 200): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

// ============================================================================
// Plugin
// ============================================================================

/**
 * Pinpoint Vite plugin.
 *
 * Adds two capabilities to your Vite dev server:
 * 1. REST API middleware for .review/ CRUD (comments + chat)
 * 2. Auto-injects the Pinpoint overlay script into HTML
 *
 * Usage:
 *   import { pinpoint } from '@pinpoint/vite-plugin'
 *
 *   export default defineConfig({
 *     plugins: [pinpoint()]
 *   })
 */
export function pinpoint(options: PinpointPluginOptions = {}): Plugin {
  const {
    endpoint = "/api/review",
    author = "",
    theme = "dark",
    position = "bottom-left",
    reviewDir: reviewDirOption = ".review",
  } = options;

  let reviewDir: string;
  let enableOverlay: boolean;

  return {
    name: "pinpoint",

    configResolved(config) {
      reviewDir = path.resolve(config.root, reviewDirOption);
      // Default: enable in dev, disable in build (unless explicitly set)
      enableOverlay = options.enable ?? config.command === "serve";
    },

    // ---- REST API Middleware ----
    configureServer(server) {
      function ensureDir(): void {
        if (!fs.existsSync(reviewDir)) {
          fs.mkdirSync(reviewDir, { recursive: true });
        }
      }

      function readJson(file: string): Record<string, unknown>[] {
        const filepath = path.join(reviewDir, file);
        if (!fs.existsSync(filepath)) return [];
        try {
          return JSON.parse(
            fs.readFileSync(filepath, "utf-8"),
          ) as Record<string, unknown>[];
        } catch {
          return [];
        }
      }

      function writeJson(file: string, data: unknown): void {
        ensureDir();
        fs.writeFileSync(
          path.join(reviewDir, file),
          JSON.stringify(data, null, 2),
        );
      }

      server.middlewares.use(async (req, res, next) => {
        const url = req.url ?? "";
        const method = req.method ?? "GET";

        // --- Comments ---
        if (url === `${endpoint}/comments` && method === "GET") {
          return sendJson(res, readJson("comments.json"));
        }

        if (url === `${endpoint}/comments` && method === "POST") {
          const body = await parseBody(req);
          const comments = readJson("comments.json");
          const comment = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            resolved: false,
            ...body,
          };
          comments.push(comment);
          writeJson("comments.json", comments);
          return sendJson(res, comment, 201);
        }

        if (
          url.startsWith(`${endpoint}/comments/`) &&
          method === "PATCH"
        ) {
          const id = url.replace(`${endpoint}/comments/`, "");
          const body = await parseBody(req);
          const comments = readJson("comments.json");
          const idx = comments.findIndex((c) => c.id === id);
          if (idx === -1) return sendJson(res, { error: "Not found" }, 404);
          comments[idx] = { ...comments[idx], ...body };
          writeJson("comments.json", comments);
          return sendJson(res, comments[idx]);
        }

        if (
          url.startsWith(`${endpoint}/comments/`) &&
          method === "DELETE"
        ) {
          const id = url.replace(`${endpoint}/comments/`, "");
          const comments = readJson("comments.json").filter(
            (c) => c.id !== id,
          );
          writeJson("comments.json", comments);
          return sendJson(res, { ok: true });
        }

        // --- Chat ---
        if (url === `${endpoint}/chat` && method === "GET") {
          return sendJson(res, readJson("chat.json"));
        }

        if (url === `${endpoint}/chat` && method === "POST") {
          const body = await parseBody(req);
          const messages = readJson("chat.json");
          const message = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            ...body,
          };
          messages.push(message);
          writeJson("chat.json", messages);
          return sendJson(res, message, 201);
        }

        next();
      });
    },

    // ---- Auto-inject overlay script into HTML ----
    transformIndexHtml(): IndexHtmlTransformResult {
      if (!enableOverlay) return [];

      const attrs: string[] = [
        `data-endpoint="${endpoint}"`,
        `data-theme="${theme}"`,
        `data-position="${position}"`,
      ];
      if (author) attrs.push(`data-author="${author}"`);

      return [
        {
          tag: "script",
          attrs: {
            type: "module",
            "data-endpoint": endpoint,
            "data-theme": theme,
            "data-position": position,
            ...(author ? { "data-author": author } : {}),
          },
          children: `
import { Pinpoint } from 'pinpoint';

const pp = new Pinpoint({
  endpoint: '${endpoint}',
  author: ${author ? `'${author}'` : "undefined"},
  theme: '${theme}',
  position: '${position}',
});

await pp.init();
window.__PINPOINT__ = pp;
`,
          injectTo: "body",
        },
      ];
    },
  };
}

export default pinpoint;
