# Pinpoint 📌

> **Like Figma comments, but for any web app — and your AI agent can read them.**

Add visual feedback pins to any website with a single script tag. Open-source, zero dependencies, self-hostable, agent-native.

![8.3KB gzipped](https://img.shields.io/badge/size-8.3KB%20gzip-blue) ![zero deps](https://img.shields.io/badge/dependencies-0-green) ![MIT](https://img.shields.io/badge/license-MIT-brightgreen)

## Quick Start

### Drop-in Script Tag (any website, zero build step)

```html
<script src="https://unpkg.com/pinpoint@latest/dist/pinpoint.iife.js"
        data-endpoint="/api/review"
        data-author="Julian"
        data-theme="dark">
</script>
```

### Vite Plugin (auto-injects in dev mode)

```bash
npm install pinpoint @pinpoint/vite-plugin
```

```js
// vite.config.js
import { defineConfig } from 'vite'
import { pinpoint } from '@pinpoint/vite-plugin'

export default defineConfig({
  plugins: [pinpoint()]
})
```

**That's it.** A 📌 button appears in the corner. Click it to enter review mode and start pinning comments on your UI.

### Programmatic

```js
import { Pinpoint } from 'pinpoint'

const pp = new Pinpoint({
  endpoint: '/api/review',
  author: 'Julian',
  theme: 'dark',
})

await pp.init()
```

## How It Works

1. **Pin comments** directly on UI elements — click anywhere in review mode
2. **Chat** about the app in a sidebar panel
3. **AI agents read** the `.review/comments.json` file and fix issues automatically
4. **Resolve** comments when done — no context switching

## Agent Integration

Pinpoint stores comments as clean JSON files that any AI coding agent can read and act on:

```
.review/
├── comments.json   # Pinned UI comments
└── chat.json       # General chat messages
```

```json
{
  "id": "abc-123",
  "screen": "/checkout",
  "selector": "button.primary",
  "elementText": "Place Order",
  "text": "This button needs more contrast against the background",
  "author": "Designer",
  "resolved": false,
  "x": 45.2,
  "y": 812,
  "createdAt": "2026-03-15T10:30:00Z"
}
```

Your AI agent reads these files, finds the relevant component, makes the fix, and marks the comment resolved. Works with Claude Code, Cursor, Copilot, and any tool that reads files.

## Two Paths: Solo → Team

### Path 1: Git (Zero Infrastructure)

Comments live in `.review/` → commit to your repo → teammates pull to see them. Your AI agent reads the same files locally. No server, no accounts, no config.

```bash
# Alice leaves comments in the browser
# Then commits them
git add .review/ && git commit -m "review: header needs work"

# Bob pulls and sees the comments
git pull

# Bob's AI agent reads .review/comments.json and fixes everything
# Agent marks comments resolved, Bob commits the result
```

### Path 2: Supabase (Real-time Multiplayer)

For teams wanting live collaboration — comments sync instantly across browsers via Supabase Realtime. Free tier covers most small teams.

**1. Create tables** — run this in your [Supabase SQL editor](https://supabase.com/dashboard):

```sql
-- Comments table
create table if not exists pinpoint_comments (
  id uuid primary key default gen_random_uuid(),
  screen text not null,
  x double precision not null,
  y double precision not null,
  selector text not null default '',
  element_text text not null default '',
  text text not null,
  author text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

-- Chat messages table
create table if not exists pinpoint_chat (
  id uuid primary key default gen_random_uuid(),
  text text not null,
  author text not null,
  created_at timestamptz not null default now()
);

-- RLS — open for dev, customize for production
alter table pinpoint_comments enable row level security;
alter table pinpoint_chat enable row level security;

create policy "Anyone can read comments" on pinpoint_comments for select using (true);
create policy "Anyone can insert comments" on pinpoint_comments for insert with check (true);
create policy "Anyone can update comments" on pinpoint_comments for update using (true);
create policy "Anyone can delete comments" on pinpoint_comments for delete using (true);
create policy "Anyone can read chat" on pinpoint_chat for select using (true);
create policy "Anyone can insert chat" on pinpoint_chat for insert with check (true);

-- Enable Realtime
alter publication supabase_realtime add table pinpoint_comments;
alter publication supabase_realtime add table pinpoint_chat;
```

**2. Connect Pinpoint:**

```js
import { createClient } from '@supabase/supabase-js'
import { Pinpoint, SupabaseAdapter } from 'pinpoint'

const supabase = createClient(
  'https://your-project.supabase.co',
  'your-anon-key'
)

const pp = new Pinpoint({
  backend: new SupabaseAdapter(supabase),
  author: 'Julian',
})

await pp.init()
```

That's it — comments persist to Postgres and sync in real-time across all connected browsers. No polling.

The `SupabaseAdapter` has zero added dependencies — it accepts your existing `@supabase/supabase-js` client instance and works with any version.

## Features

- 📌 **Pin comments** on any UI element with a click
- 💬 **Chat panel** for general feedback and discussion
- 🤖 **Agent-native** — `.review/` JSON files designed for AI coding agents
- 🎨 **Themeable** — dark, light, auto, or custom colors via CSS properties
- 🔌 **Pluggable backends** — filesystem, Supabase (real-time), or bring your own
- 📦 **Zero dependencies** — 8.3KB gzipped, nothing to install
- 🏠 **Shadow DOM isolated** — closed shadow root, no CSS conflicts with your app
- 🧭 **SPA-aware** — auto-detects route changes (History API, hash, MutationObserver)
- ⌨️ **Keyboard friendly** — Escape to dismiss, Enter to submit

## Packages

| Package | Description | Size |
|---------|-------------|------|
| `pinpoint` | Core overlay engine (vanilla JS) | 8.3KB gzip |
| `@pinpoint/vite-plugin` | Vite dev server integration | 1.2KB gzip |

## Configuration

```js
const pp = new Pinpoint({
  // Backend
  backend: 'filesystem',            // 'filesystem' | 'memory' | adapter instance
  endpoint: '/api/review',           // REST endpoint (filesystem backend)

  // Identity
  author: 'Julian',                  // Default author name
  persistAuthor: true,               // Remember in localStorage

  // UI
  theme: 'dark',                     // 'dark' | 'light' | 'auto' | ThemeOverrides
  position: 'bottom-left',           // Toolbar: 'bottom-left' | 'bottom-right' | 'top-left' | 'top-right'

  // Behavior
  detectRoutes: true,                // Auto-detect SPA navigation
})
```

### Script Tag Attributes

When using the IIFE drop-in, configure via `data-*` attributes:

```html
<script src="pinpoint.iife.js"
        data-endpoint="/api/review"
        data-author="Julian"
        data-theme="dark"
        data-position="bottom-left">
</script>
```

### Theme Overrides

```js
const pp = new Pinpoint({
  theme: {
    primary: '#6366f1',     // Buttons, active states
    background: '#0f0f23',  // Panel backgrounds
    surface: '#1a1a3e',     // Cards, inputs
    text: '#ffffff',        // Primary text
    textMuted: '#888888',   // Secondary text
    border: '#2a2a40',      // Borders
    pinColor: '#ff6b35',    // Pin markers
    font: 'Inter, system-ui, sans-serif',
  }
})
```

Or use `'auto'` to follow the user's system preference (`prefers-color-scheme`).

## Backends

### Filesystem (default)

Works with the Vite plugin out of the box. Comments are stored as JSON files in `.review/` — perfect for solo devs and git-based workflows.

### Supabase (real-time)

Real-time sync via `postgres_changes`. See [setup instructions above](#path-2-supabase-real-time-multiplayer).

```js
import { SupabaseAdapter } from 'pinpoint'

new SupabaseAdapter(supabaseClient, {
  commentsTable: 'pinpoint_comments',  // default
  chatTable: 'pinpoint_chat',          // default
})
```

### Memory (demos & testing)

In-memory store, no persistence. Great for playgrounds and tests.

```js
const pp = new Pinpoint({ backend: 'memory' })
```

### Custom (bring your own)

Implement the `ReviewAdapter` interface to connect to any storage:

```ts
import type { ReviewAdapter } from 'pinpoint'

const myBackend: ReviewAdapter = {
  getComments: () =>
    fetch('/my-api/comments').then(r => r.json()),

  addComment: (c) =>
    fetch('/my-api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(c),
    }).then(r => r.json()),

  updateComment: (id, updates) =>
    fetch(`/my-api/comments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    }).then(r => r.json()),

  deleteComment: (id) =>
    fetch(`/my-api/comments/${id}`, { method: 'DELETE' }).then(() => {}),

  getChatMessages: () =>
    fetch('/my-api/chat').then(r => r.json()),

  addChatMessage: (m) =>
    fetch('/my-api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(m),
    }).then(r => r.json()),

  // Optional: real-time updates
  subscribe: (listener) => {
    const ws = new WebSocket('wss://my-api/ws')
    ws.onmessage = (e) => listener(JSON.parse(e.data))
    return () => ws.close()
  },
}

const pp = new Pinpoint({ backend: myBackend })
```

## Vite Plugin Options

```js
import { pinpoint } from '@pinpoint/vite-plugin'

pinpoint({
  enable: true,              // Auto-detected: true in dev, false in build
  endpoint: '/api/review',   // REST API prefix
  author: '',                // Default author
  theme: 'dark',             // Theme preset
  position: 'bottom-left',   // Toolbar position
  reviewDir: '.review',      // Data directory (relative to project root)
})
```

The plugin does two things:
1. **REST API middleware** — serves CRUD endpoints for `.review/comments.json` and `.review/chat.json`
2. **HTML injection** — auto-injects the Pinpoint overlay script in dev mode

## API Reference

```ts
const pp = new Pinpoint(config)

await pp.init()              // Mount overlay, load data
pp.destroy()                 // Remove overlay, clean up listeners

pp.toggleReviewMode()        // Toggle pin placement mode
pp.enterReviewMode()         // Enter review mode
pp.exitReviewMode()          // Exit review mode
pp.toggleChat()              // Toggle chat panel

pp.setAuthor('name')         // Set author name
pp.getComments()             // Get current comments (sync)
pp.getChatMessages()         // Get current chat messages (sync)
```

## Comparison

| | Pinpoint | MarkUp.io | Pastel | BugHerd | Marker.io |
|---|---|---|---|---|---|
| **Open Source** | ✅ MIT | ❌ | ❌ | ❌ | ❌ |
| **Self-Hostable** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **AI Agent Integration** | ✅ Native | ❌ | ❌ | ❌ | ❌ |
| **Zero Dependencies** | ✅ | ❌ | ❌ | ❌ | ❌ |
| **Real-time Multiplayer** | ✅ (Supabase) | ✅ | ✅ | ✅ | ✅ |
| **Framework Agnostic** | ✅ | Partial | ❌ | Partial | Partial |
| **Price** | **Free** | $49+/mo | $99+/mo | $39+/mo | $59+/mo |

## License

MIT — use it however you want.
