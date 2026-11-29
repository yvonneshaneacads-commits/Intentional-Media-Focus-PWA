import type { ThemeAndProfileConfig } from "../../types/schema.ts";
import { adjustPalette, paletteCssVars } from "./palette.ts";

/**
 * Writes the palette to the document: CSS variables for the shell and shadcn
 * components, plus the mobile browser chrome colour.
 */
export function applyThemeToDocument(theme: ThemeAndProfileConfig): void {
  if (typeof document === "undefined") return;
  const palette = adjustPalette(theme.extractedPalette, theme.paletteAdjustments);
  const root = document.documentElement;
  for (const [name, value] of Object.entries(paletteCssVars(palette))) {
    root.style.setProperty(name, value);
  }
  root.style.colorScheme = palette.isDark ? "dark" : "light";

  const families: Record<string, string> = {
    sans: 'var(--font-sans), system-ui, -apple-system, "Segoe UI", sans-serif',
    mono: 'var(--font-mono), ui-monospace, "SFMono-Regular", Menlo, monospace',
    serif: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
  };
  if (document.body) {
    document.body.style.fontFamily = families[theme.fontFamily] ?? families.sans;
  }
  root.style.fontSize = theme.fontScale === "compact" ? "15px" : theme.fontScale === "large" ? "18px" : "16px";

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", palette.bgMain);
  else {
    const created = document.createElement("meta");
    created.name = "theme-color";
    created.content = palette.bgMain;
    document.head.appendChild(created);
  }
}
