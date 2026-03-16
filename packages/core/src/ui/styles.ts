/**
 * All Pinpoint CSS — injected into Shadow DOM.
 * Uses CSS custom properties (--pp-*) set by the theme system.
 * No styles leak out, no host styles leak in.
 */
export const STYLES = /* css */ `
/* ---- Reset inside shadow DOM ---- */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

/* ---- Toolbar ---- */
.pp-toolbar {
  position: fixed;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--pp-bg);
  border-radius: 2rem;
  padding: 0.5rem;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.5);
  border: 1px solid var(--pp-border);
  pointer-events: auto;
  font-family: var(--pp-font);
  z-index: 1;
}

.pp-toolbar--bottom-left   { bottom: 1.5rem; left: 1.5rem; }
.pp-toolbar--bottom-right  { bottom: 1.5rem; right: 1.5rem; }
.pp-toolbar--top-left      { top: 1.5rem; left: 1.5rem; }
.pp-toolbar--top-right     { top: 1.5rem; right: 1.5rem; }

.pp-btn {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--pp-text-muted);
  font-size: 1.1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s;
  padding: 0;
  font-family: var(--pp-font);
}

.pp-btn:hover {
  background: var(--pp-surface);
  color: var(--pp-text);
}

.pp-btn--active {
  background: var(--pp-primary);
  color: #fff;
}

.pp-btn--active:hover {
  background: var(--pp-primary);
  filter: brightness(0.9);
}

.pp-author {
  color: var(--pp-text-muted);
  font-size: 0.8rem;
  padding: 0 0.5rem;
  cursor: pointer;
  user-select: none;
  font-family: var(--pp-font);
}

.pp-author:hover {
  color: var(--pp-text);
}

.pp-badge {
  background: #ff4757;
  color: #fff;
  font-size: 0.7rem;
  font-weight: bold;
  min-width: 1.3rem;
  height: 1.3rem;
  border-radius: 0.65rem;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 0.35rem;
  font-family: var(--pp-font);
}

.pp-btn--resolve-all {
  font-size: 0.9rem;
  color: #2ed573;
}

.pp-btn--resolve-all:hover {
  background: rgba(46, 213, 115, 0.15);
}

/* ---- Author Prompt ---- */
.pp-author-prompt {
  position: absolute;
  background: var(--pp-bg);
  border: 1px solid var(--pp-border);
  border-radius: 0.75rem;
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  min-width: 220px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.4);
  font-family: var(--pp-font);
}

.pp-toolbar--bottom-left .pp-author-prompt,
.pp-toolbar--bottom-right .pp-author-prompt {
  bottom: calc(100% + 0.75rem);
  left: 0;
}

.pp-toolbar--top-left .pp-author-prompt,
.pp-toolbar--top-right .pp-author-prompt {
  top: calc(100% + 0.75rem);
  left: 0;
}

.pp-author-prompt label {
  font-size: 0.8rem;
  color: var(--pp-text-muted);
}

.pp-author-prompt input {
  padding: 0.4rem 0.6rem;
  border-radius: 0.4rem;
  border: 1px solid var(--pp-border);
  background: var(--pp-surface);
  color: var(--pp-text);
  font-size: 0.9rem;
  font-family: var(--pp-font);
  outline: none;
}

.pp-author-prompt input:focus {
  border-color: var(--pp-primary);
}

.pp-author-prompt button {
  padding: 0.4rem 0.8rem;
  border-radius: 0.4rem;
  border: none;
  background: var(--pp-primary);
  color: #fff;
  cursor: pointer;
  font-size: 0.85rem;
  font-family: var(--pp-font);
}

/* ---- Screen Info Banner ---- */
.pp-banner {
  position: fixed;
  top: 0.75rem;
  left: 50%;
  transform: translateX(-50%);
  background: var(--pp-bg);
  color: var(--pp-text-muted);
  font-size: 0.8rem;
  padding: 0.4rem 1.25rem;
  border-radius: 1rem;
  border: 1px solid var(--pp-border);
  pointer-events: none;
  white-space: nowrap;
  font-family: var(--pp-font);
  z-index: 1;
}

/* ---- Pin Layer (absolute, scrolls with page) ---- */
.pp-pins {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 0;
  overflow: visible;
  pointer-events: none;
  z-index: 1;
}

/* ---- Pin Markers ---- */
.pp-pin {
  position: absolute;
  transform: translate(-50%, -50%);
  pointer-events: auto;
  cursor: pointer;
}

.pp-pin__dot {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  background: var(--pp-pin-color);
  color: #fff;
  font-size: 0.75rem;
  font-weight: bold;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  transition: transform 0.15s, box-shadow 0.15s;
  border: 2px solid #fff;
  font-family: var(--pp-font);
}

.pp-pin:hover .pp-pin__dot {
  transform: scale(1.15);
  box-shadow: 0 3px 12px rgba(0, 0, 0, 0.4);
}

.pp-pin--selected .pp-pin__dot {
  background: var(--pp-primary);
}

.pp-pin--new .pp-pin__dot {
  background: var(--pp-primary);
  animation: pp-pulse 1.5s infinite;
}

@keyframes pp-pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(74, 124, 255, 0.5); }
  50%      { box-shadow: 0 0 0 10px rgba(74, 124, 255, 0); }
}

/* ---- Pin Popover ---- */
.pp-popover {
  position: absolute;
  top: 2.5rem;
  left: -0.5rem;
  background: var(--pp-bg);
  border: 1px solid var(--pp-border);
  border-radius: 0.75rem;
  padding: 0.75rem;
  min-width: 240px;
  max-width: 320px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  cursor: default;
  font-family: var(--pp-font);
}

.pp-popover__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.5rem;
  gap: 0.75rem;
}

.pp-popover__header strong {
  color: var(--pp-text);
  font-size: 0.85rem;
}

.pp-popover__header span {
  color: var(--pp-text-muted);
  font-size: 0.7rem;
  white-space: nowrap;
}

.pp-popover__text {
  color: var(--pp-text);
  font-size: 0.85rem;
  margin: 0 0 0.5rem;
  line-height: 1.4;
  opacity: 0.9;
}

.pp-popover__selector {
  display: block;
  color: var(--pp-primary);
  font-size: 0.7rem;
  margin-bottom: 0.25rem;
  word-break: break-all;
  background: rgba(0, 0, 0, 0.2);
  padding: 0.25rem 0.5rem;
  border-radius: 0.3rem;
  font-family: monospace;
}

.pp-popover__context {
  color: var(--pp-text-muted);
  font-size: 0.7rem;
  margin-bottom: 0.5rem;
  font-style: italic;
}

.pp-popover__actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.pp-popover__actions button {
  flex: 1;
  padding: 0.35rem 0.5rem;
  border-radius: 0.4rem;
  border: 1px solid var(--pp-border);
  background: transparent;
  color: var(--pp-text-muted);
  font-size: 0.75rem;
  cursor: pointer;
  font-family: var(--pp-font);
}

.pp-popover__actions button:hover {
  background: var(--pp-surface);
  color: var(--pp-text);
}

/* ---- Comment Input ---- */
.pp-input {
  position: absolute;
  transform: translate(-50%, 0);
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: auto;
}

.pp-input__form {
  margin-top: 0.5rem;
  background: var(--pp-bg);
  border: 2px solid var(--pp-primary);
  border-radius: 0.75rem;
  padding: 0.75rem;
  min-width: 280px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
  font-family: var(--pp-font);
}

.pp-input__form textarea {
  width: 100%;
  padding: 0.5rem;
  border-radius: 0.4rem;
  border: 1px solid var(--pp-border);
  background: var(--pp-surface);
  color: var(--pp-text);
  font-size: 0.85rem;
  font-family: var(--pp-font);
  resize: vertical;
  min-height: 60px;
  outline: none;
}

.pp-input__form textarea:focus {
  border-color: var(--pp-primary);
}

.pp-input__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.pp-input__actions button {
  padding: 0.35rem 0.75rem;
  border-radius: 0.4rem;
  border: 1px solid var(--pp-border);
  background: transparent;
  color: var(--pp-text-muted);
  font-size: 0.8rem;
  cursor: pointer;
  font-family: var(--pp-font);
}

.pp-input__actions button:hover {
  background: var(--pp-surface);
  color: var(--pp-text);
}

.pp-input__submit {
  background: var(--pp-primary) !important;
  color: #fff !important;
  border-color: var(--pp-primary) !important;
}

.pp-input__submit:hover {
  filter: brightness(0.9);
}

.pp-input__submit:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* ---- Chat Panel ---- */
.pp-chat {
  position: fixed;
  top: 0;
  right: 0;
  width: 380px;
  max-width: 90vw;
  height: 100vh;
  background: var(--pp-bg);
  border-left: 1px solid var(--pp-border);
  display: flex;
  flex-direction: column;
  box-shadow: -8px 0 32px rgba(0, 0, 0, 0.3);
  pointer-events: auto;
  font-family: var(--pp-font);
  z-index: 2;
}

.pp-chat__header {
  position: relative;
  padding: 1.25rem 1rem 1rem;
  border-bottom: 1px solid var(--pp-border);
}

.pp-chat__header h3 {
  margin: 0;
  font-size: 1rem;
  color: var(--pp-text);
}

.pp-chat__subtitle {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: var(--pp-text-muted);
}

.pp-chat__close {
  position: absolute;
  top: 1rem;
  right: 0.75rem;
  width: 2rem;
  height: 2rem;
  border-radius: 50%;
  border: none;
  background: transparent;
  color: var(--pp-text-muted);
  font-size: 1rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.pp-chat__close:hover {
  background: var(--pp-surface);
  color: var(--pp-text);
}

.pp-chat__messages {
  flex: 1;
  overflow-y: auto;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.pp-chat__empty {
  color: var(--pp-text-muted);
  text-align: center;
  margin-top: 2rem;
  font-size: 0.85rem;
  line-height: 1.5;
}

.pp-chat__msg {
  background: var(--pp-surface);
  border-radius: 0.75rem;
  padding: 0.75rem;
}

.pp-chat__msg-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.35rem;
}

.pp-chat__msg-header strong {
  color: var(--pp-text);
  font-size: 0.85rem;
}

.pp-chat__msg-header span {
  color: var(--pp-text-muted);
  font-size: 0.7rem;
}

.pp-chat__msg p {
  margin: 0;
  color: var(--pp-text);
  font-size: 0.85rem;
  line-height: 1.4;
  white-space: pre-wrap;
  opacity: 0.9;
}

.pp-chat__input-area {
  padding: 0.75rem 1rem;
  border-top: 1px solid var(--pp-border);
  display: flex;
  gap: 0.5rem;
  align-items: flex-end;
}

.pp-chat__input-area textarea {
  flex: 1;
  padding: 0.5rem;
  border-radius: 0.5rem;
  border: 1px solid var(--pp-border);
  background: var(--pp-surface);
  color: var(--pp-text);
  font-size: 0.85rem;
  font-family: var(--pp-font);
  resize: none;
  outline: none;
}

.pp-chat__input-area textarea:focus {
  border-color: var(--pp-primary);
}

.pp-chat__input-area textarea:disabled {
  opacity: 0.4;
}

.pp-chat__input-area button {
  padding: 0.5rem 1rem;
  border-radius: 0.5rem;
  border: none;
  background: var(--pp-primary);
  color: #fff;
  cursor: pointer;
  font-size: 0.85rem;
  white-space: nowrap;
  font-family: var(--pp-font);
}

.pp-chat__input-area button:hover {
  filter: brightness(0.9);
}

.pp-chat__input-area button:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

/* ---- Mobile ---- */
@media (max-width: 640px) {
  .pp-toolbar { bottom: 1rem; left: 1rem; }
  .pp-chat { width: 100vw; }
  .pp-input__form { min-width: 220px; }
  .pp-popover { min-width: 200px; }
}
`;
