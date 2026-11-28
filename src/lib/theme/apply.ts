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

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", palette.bgMain);
  else {
    const created = document.createElement("meta");
    created.name = "theme-color";
    created.content = palette.bgMain;
    document.head.appendChild(created);
  }
}
