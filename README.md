# Pinpoint 📌

> **Like Figma comments, but for any web app — and your AI agent can read them.**

Add visual feedback pins to any website with a single script tag. Open-source, self-hostable, agent-native.

## Quick Start (60 seconds)

### Any Website

```html
<script src="https://unpkg.com/pinpoint@latest/dist/pinpoint.iife.js"></script>
```

### Vite Projects

```bash
npm install pinpoint @pinpoint/vite-plugin
```

```js
// vite.config.js
import { pinpoint } from '@pinpoint/vite-plugin'

export default defineConfig({
  plugins: [pinpoint()]
})
```

**That's it.** Click the 📌 button to start leaving comments.

## How It Works

1. **Pin comments** directly on UI elements — click anywhere in review mode
2. **Chat** about the app in a sidebar panel
3. **AI agents read** the `.review/comments.json` file and fix issues automatically
4. **Resolve** comments when done — no context switching

## Agent Integration

Comments are stored as clean JSON that any AI coding agent can read:

```json
{
  "id": "abc-123",
  "text": "This button needs more contrast",
  "selector": "button.primary",
  "screen": "/checkout",
  "resolved": false,
  "author": "Designer"
}
```

Works with Claude Code, Cursor, Copilot, and any tool that reads files.

## Two Golden Paths

### Path 1: Git (Zero Infrastructure)

Comments live in `.review/` → commit to your repo → teammates pull to see them. Your AI agent reads the same files. No server needed.

### Path 2: Supabase (Real-time Multiplayer)

For teams wanting live collaboration:

```js
import { Pinpoint } from 'pinpoint'
import { SupabaseAdapter } from 'pinpoint/backends'

const pp = new Pinpoint({
  backend: new SupabaseAdapter(supabaseUrl, supabaseKey)
})
```

## Features

- 🎯 **Pin comments** on any UI element
- 💬 **Chat panel** for general feedback
- 🤖 **Agent-native** — `.review/` JSON files for AI tools
- 🎨 **Themeable** — dark, light, auto, or custom colors
- 🔌 **Pluggable backends** — filesystem, Supabase, custom
- 📦 **Zero dependencies** — 7.7KB gzipped
- 🏠 **Shadow DOM isolated** — no CSS conflicts
- 🧭 **SPA-aware** — detects route changes automatically

## Packages

| Package | Description | Size |
|---------|-------------|------|
| `pinpoint` | Core overlay engine | 7.7KB gzip |
| `@pinpoint/vite-plugin` | Vite dev server integration | 1.2KB gzip |

## Configuration

```js
const pp = new Pinpoint({
  backend: 'filesystem',        // 'filesystem' | 'memory' | custom adapter
  endpoint: '/api/review',      // REST API endpoint
  author: 'Julian',             // Default author name
  theme: 'dark',                // 'dark' | 'light' | 'auto' | { primary: '#6366f1' }
  position: 'bottom-left',      // Toolbar position
  detectRoutes: true,           // Auto-detect SPA navigation
  persistAuthor: true,          // Remember name in localStorage
})
```

## Custom Backend

Implement the `ReviewAdapter` interface to connect to any storage:

```ts
import type { ReviewAdapter } from 'pinpoint'

const myAdapter: ReviewAdapter = {
  getComments: () => fetch('/my-api/comments').then(r => r.json()),
  addComment: (c) => fetch('/my-api/comments', { method: 'POST', body: JSON.stringify(c) }).then(r => r.json()),
  updateComment: (id, updates) => fetch(`/my-api/comments/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }).then(r => r.json()),
  deleteComment: (id) => fetch(`/my-api/comments/${id}`, { method: 'DELETE' }).then(() => {}),
  getChatMessages: () => fetch('/my-api/chat').then(r => r.json()),
  addChatMessage: (m) => fetch('/my-api/chat', { method: 'POST', body: JSON.stringify(m) }).then(r => r.json()),
}
```

## License

MIT
