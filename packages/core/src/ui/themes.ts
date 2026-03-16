import type { ThemeOverrides } from "../types.js";

export interface ResolvedTheme {
  primary: string;
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  pinColor: string;
  font: string;
}

const DARK: ResolvedTheme = {
  primary: "#4a7cff",
  background: "#1a1a2e",
  surface: "#2a2a40",
  text: "#ffffff",
  textMuted: "#888888",
  border: "#2a2a40",
  pinColor: "#ff6b35",
  font: "system-ui, -apple-system, sans-serif",
};

const LIGHT: ResolvedTheme = {
  primary: "#2563eb",
  background: "#ffffff",
  surface: "#f8fafc",
  text: "#0f172a",
  textMuted: "#64748b",
  border: "#e2e8f0",
  pinColor: "#ea580c",
  font: "system-ui, -apple-system, sans-serif",
};

export function resolveTheme(
  input: "dark" | "light" | "auto" | ThemeOverrides | undefined,
): ResolvedTheme {
  if (!input || input === "dark") return DARK;
  if (input === "light") return LIGHT;
  if (input === "auto") {
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches;
    return prefersDark ? DARK : LIGHT;
  }
  // Merge overrides onto dark base
  return { ...DARK, ...input };
}

export function themeToCSS(theme: ResolvedTheme): string {
  return `
    --pp-primary: ${theme.primary};
    --pp-bg: ${theme.background};
    --pp-surface: ${theme.surface};
    --pp-text: ${theme.text};
    --pp-text-muted: ${theme.textMuted};
    --pp-border: ${theme.border};
    --pp-pin-color: ${theme.pinColor};
    --pp-font: ${theme.font};
  `;
}
