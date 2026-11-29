import type { ExtractedPalette, PaletteAdjustments } from "../../types/schema.ts";

export type Rgb = { r: number; g: number; b: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function hexToRgb(hex: string): Rgb {
  const clean = hex.replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const value = Number.parseInt(full.slice(0, 6) || "000000", 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

export function rgbToHex({ r, g, b }: Rgb): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: Rgb): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const delta = max - min;
  if (delta === 0) return { h: 0, s: 0, l };
  const s = delta / (1 - Math.abs(2 * l - 1));
  let h: number;
  if (max === rn) h = ((gn - bn) / delta) % 6;
  else if (max === gn) h = (bn - rn) / delta + 2;
  else h = (rn - gn) / delta + 4;
  return { h: (h * 60 + 360) % 360, s, l };
}

export function hslToHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const saturation = clamp(s, 0, 1);
  const lightness = clamp(l, 0, 1);
  const c = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = lightness - c / 2;
  let rgb: [number, number, number];
  if (hue < 60) rgb = [c, x, 0];
  else if (hue < 120) rgb = [x, c, 0];
  else if (hue < 180) rgb = [0, c, x];
  else if (hue < 240) rgb = [0, x, c];
  else if (hue < 300) rgb = [x, 0, c];
  else rgb = [c, 0, x];
  return rgbToHex({ r: (rgb[0] + m) * 255, g: (rgb[1] + m) * 255, b: (rgb[2] + m) * 255 });
}

/** WCAG relative luminance. */
export function relativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

/** Lightens (positive) or darkens (negative) a colour by mixing toward white/black. */
export function shiftLightness(hex: string, delta: number): string {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  return hslToHex(h, s, clamp(l + delta, 0, 1));
}

/** Nudges an ink colour until it clears the requested WCAG ratio on `background`. */
export function ensureContrast(ink: string, background: string, minimum = 4.5): string {
  if (contrastRatio(ink, background) >= minimum) return ink;
  const towardLight = relativeLuminance(background) < 0.4;
  let current = ink;
  for (let step = 1; step <= 20; step += 1) {
    current = shiftLightness(ink, (towardLight ? 1 : -1) * step * 0.04);
    if (contrastRatio(current, background) >= minimum) return current;
  }
  return towardLight ? "#ffffff" : "#000000";
}

type Cluster = { rgb: Rgb; count: number };

function channelRange(pixels: Rgb[], channel: keyof Rgb): number {
  let min = 255;
  let max = 0;
  for (const pixel of pixels) {
    const value = pixel[channel];
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return max - min;
}

function widestChannel(pixels: Rgb[]): keyof Rgb {
  const ranges: Array<[keyof Rgb, number]> = [
    ["r", channelRange(pixels, "r")],
    ["g", channelRange(pixels, "g")],
    ["b", channelRange(pixels, "b")],
  ];
  ranges.sort((a, b) => b[1] - a[1]);
  return ranges[0][0];
}

/** Median-cut quantisation: split the widest box until we have enough clusters. */
export function medianCut(pixels: Rgb[], target = 8): Cluster[] {
  if (pixels.length === 0) return [];
  let boxes: Rgb[][] = [pixels];
  while (boxes.length < target) {
    let bestIndex = -1;
    let bestScore = 0;
    let bestChannel: keyof Rgb = "r";
    boxes.forEach((box, index) => {
      if (box.length < 2) return;
      const channel = widestChannel(box);
      const score = channelRange(box, channel) * box.length;
      if (score > bestScore) {
        bestScore = score;
        bestIndex = index;
        bestChannel = channel;
      }
    });
    if (bestIndex < 0 || bestScore === 0) break;
    const box = boxes[bestIndex];
    const sorted = [...box].sort((a, b) => a[bestChannel] - b[bestChannel]);
    const middle = Math.floor(sorted.length / 2);
    boxes = [
      ...boxes.slice(0, bestIndex),
      sorted.slice(0, middle),
      sorted.slice(middle),
      ...boxes.slice(bestIndex + 1),
    ];
  }
  return boxes.map((box) => {
    const total = box.reduce(
      (acc, pixel) => ({ r: acc.r + pixel.r, g: acc.g + pixel.g, b: acc.b + pixel.b }),
      { r: 0, g: 0, b: 0 },
    );
    return {
      rgb: { r: total.r / box.length, g: total.g / box.length, b: total.b / box.length },
      count: box.length,
    };
  });
}

function buildPalette(dominant: Rgb, accent: Rgb, secondary: Rgb): ExtractedPalette {
  const dominantHsl = rgbToHsl(dominant);
  const accentHsl = rgbToHsl(accent);
  const secondaryHsl = rgbToHsl(secondary);
  const isDark = relativeLuminance(rgbToHex(dominant)) < 0.5;

  if (isDark) {
    const bgMain = hslToHex(dominantHsl.h, clamp(dominantHsl.s * 0.5, 0.08, 0.22), 0.055);
    const bgSurface = hslToHex(dominantHsl.h, clamp(dominantHsl.s * 0.45, 0.07, 0.2), 0.085);
    const bgElevated = hslToHex(dominantHsl.h, clamp(dominantHsl.s * 0.4, 0.06, 0.18), 0.125);
    const accentPrimary = hslToHex(accentHsl.h, clamp(accentHsl.s, 0.55, 1), clamp(accentHsl.l, 0.5, 0.62));
    const accentSecondary = hslToHex(secondaryHsl.h, clamp(secondaryHsl.s, 0.32, 0.72), clamp(secondaryHsl.l, 0.5, 0.66));
    const textPrimary = ensureContrast("#f7f9f8", bgMain, 7);
    return {
      bgMain,
      bgSurface,
      bgElevated,
      accentPrimary,
      accentSecondary,
      textPrimary,
      textMuted: ensureContrast("#b3bdc2", bgMain, 4.5),
      isDark: true,
    };
  }

  const bgMain = hslToHex(dominantHsl.h, clamp(dominantHsl.s * 0.4, 0.04, 0.14), 0.975);
  const bgSurface = hslToHex(dominantHsl.h, clamp(dominantHsl.s * 0.3, 0.03, 0.1), 0.995);
  const bgElevated = hslToHex(dominantHsl.h, clamp(dominantHsl.s * 0.35, 0.04, 0.12), 0.94);
  const accentPrimary = hslToHex(accentHsl.h, clamp(accentHsl.s, 0.5, 1), clamp(accentHsl.l, 0.32, 0.44));
  const accentSecondary = hslToHex(secondaryHsl.h, clamp(secondaryHsl.s, 0.35, 0.7), clamp(secondaryHsl.l, 0.4, 0.52));
  const textPrimary = ensureContrast("#0f1720", bgMain, 7);
  return {
    bgMain,
    bgSurface,
    bgElevated,
    accentPrimary,
    accentSecondary,
    textPrimary,
    textMuted: ensureContrast("#4b5563", bgMain, 4.5),
    isDark: false,
  };
}

/** Chooses dominant/secondary/accent clusters and returns accessible tokens. */
export function extractPaletteFromPixels(pixels: Rgb[]): ExtractedPalette {
  const usable = pixels.filter((pixel) => Number.isFinite(pixel.r) && Number.isFinite(pixel.g) && Number.isFinite(pixel.b));
  if (usable.length === 0) return DEFAULT_PALETTE;
  const clusters = medianCut(usable, 8).sort((a, b) => b.count - a.count);
  const total = clusters.reduce((sum, cluster) => sum + cluster.count, 0);
  const dominant = clusters[0].rgb;
  const secondary = (clusters[1] ?? clusters[0]).rgb;

  const byChroma = [...clusters].sort((a, b) => {
    const ca = rgbToHsl(a.rgb);
    const cb = rgbToHsl(b.rgb);
    const chromaA = ca.s * (ca.l > 0.05 && ca.l < 0.95 ? 1 : 0.2) * (0.4 + 0.6 * (a.count / total));
    const chromaB = cb.s * (cb.l > 0.05 && cb.l < 0.95 ? 1 : 0.2) * (0.4 + 0.6 * (b.count / total));
    return chromaB - chromaA;
  });
  const accentCluster = byChroma[0];
  const accent = accentCluster && rgbToHsl(accentCluster.rgb).s > 0.12 ? accentCluster.rgb : { r: 74, g: 222, b: 154 };

  return buildPalette(dominant, accent, secondary);
}

/** Applies the two manual sliders and keeps text contrast intact. */
export function adjustPalette(palette: ExtractedPalette, adjustments: PaletteAdjustments): ExtractedPalette {
  const saturation = clamp(adjustments.saturationMultiplier, 0.4, 1.8);
  const brightness = clamp(adjustments.brightnessOffset, -0.08, 0.08);
  const shift = (hex: string, extraLightness = 0): string => {
    const hsl = rgbToHsl(hexToRgb(hex));
    return hslToHex(hsl.h, clamp(hsl.s * saturation, 0, 1), clamp(hsl.l + brightness + extraLightness, 0, 1));
  };

  const bgMain = shift(palette.bgMain);
  const bgSurface = shift(palette.bgSurface);
  const bgElevated = shift(palette.bgElevated);
  const accentPrimary = shift(palette.accentPrimary);
  const accentSecondary = shift(palette.accentSecondary);
  const textPrimary = ensureContrast(palette.textPrimary, bgMain, palette.isDark ? 7 : 7);
  return {
    ...palette,
    bgMain,
    bgSurface,
    bgElevated,
    accentPrimary,
    accentSecondary,
    textPrimary,
    textMuted: ensureContrast(palette.textMuted, bgMain, 4.5),
  };
}


/* ------------------------------- custom themes ----------------------------- */

export type PaletteInput = {
  /** Page background. Hue and saturation tint the whole surface scale. */
  background: string;
  /** Highest-chroma accent (buttons, active states). */
  accent: string;
  /** Optional second accent; defaults to a neighbouring hue. */
  secondary?: string;
  isDark: boolean;
};

/**
 * Builds the full token set from two user-chosen colours. Backgrounds are
 * softened, accents are pushed into a usable lightness band, and ink colours
 * are contrast-checked, so manual theming cannot produce unreadable text.
 */
export function derivePalette({ background, accent, secondary, isDark }: PaletteInput): ExtractedPalette {
  const bg = rgbToHsl(hexToRgb(background));
  const accentHsl = rgbToHsl(hexToRgb(accent));
  const secondaryHsl = secondary
    ? rgbToHsl(hexToRgb(secondary))
    : { h: (accentHsl.h + 42) % 360, s: Math.max(0.25, accentHsl.s * 0.75), l: accentHsl.l };

  if (isDark) {
    const baseL = clamp(bg.l, 0.025, 0.16);
    const bgMain = hslToHex(bg.h, clamp(bg.s, 0.02, 0.28), baseL);
    const bgSurface = hslToHex(bg.h, clamp(bg.s * 0.9, 0.03, 0.24), clamp(baseL + 0.03, 0.05, 0.19));
    const bgElevated = hslToHex(bg.h, clamp(bg.s * 0.8, 0.03, 0.22), clamp(baseL + 0.07, 0.08, 0.25));
    const accentPrimary = hslToHex(accentHsl.h, clamp(accentHsl.s, 0.45, 1), clamp(accentHsl.l, 0.48, 0.68));
    const accentSecondary = hslToHex(secondaryHsl.h, clamp(secondaryHsl.s, 0.3, 0.85), clamp(secondaryHsl.l, 0.45, 0.72));
    return {
      bgMain,
      bgSurface,
      bgElevated,
      accentPrimary,
      accentSecondary,
      textPrimary: ensureContrast("#f7f9f8", bgMain, 7),
      textMuted: ensureContrast("#a7b1b6", bgMain, 4.5),
      isDark: true,
    };
  }

  const baseL = clamp(bg.l, 0.9, 0.985);
  const bgMain = hslToHex(bg.h, clamp(bg.s, 0.02, 0.2), baseL);
  const bgSurface = hslToHex(bg.h, clamp(bg.s * 0.8, 0.02, 0.16), clamp(baseL + 0.02, 0.94, 1));
  const bgElevated = hslToHex(bg.h, clamp(bg.s, 0.03, 0.2), clamp(baseL - 0.045, 0.86, 0.96));
  const accentPrimary = hslToHex(accentHsl.h, clamp(accentHsl.s, 0.45, 1), clamp(accentHsl.l, 0.3, 0.46));
  const accentSecondary = hslToHex(secondaryHsl.h, clamp(secondaryHsl.s, 0.3, 0.85), clamp(secondaryHsl.l, 0.32, 0.5));
  return {
    bgMain,
    bgSurface,
    bgElevated,
    accentPrimary,
    accentSecondary,
    textPrimary: ensureContrast("#0f1720", bgMain, 7),
    textMuted: ensureContrast("#4b5563", bgMain, 4.5),
    isDark: false,
  };
}

export type ThemePreset = {
  id: string;
  name: string;
  hint: string;
  input: PaletteInput;
  palette: ExtractedPalette;
};

function preset(id: string, name: string, hint: string, input: PaletteInput): ThemePreset {
  return { id, name, hint, input, palette: derivePalette(input) };
}

/**
 * Starting points, not themes to lock you in: every preset can be edited by
 * changing its base and accent colours.
 */
export const THEME_PRESETS: ThemePreset[] = [
  preset("ink", "Deep Ink", "Dark · mint", { background: "#0b0d10", accent: "#4ade9a", secondary: "#f2b95c", isDark: true }),
  preset("parchment", "Parchment", "Light · amber", { background: "#f4efe4", accent: "#b45309", secondary: "#0f766e", isDark: false }),
  preset("slate", "Slate & Sky", "Light · blue", { background: "#eef2f7", accent: "#2563eb", secondary: "#7c3aed", isDark: false }),
  preset("paper", "Paper & Ink", "Light · navy + coral", { background: "#fbf3e6", accent: "#2f3a56", secondary: "#e2725b", isDark: false }),
  preset("plum", "Plum Noir", "Dark · violet", { background: "#150f1d", accent: "#c084fc", secondary: "#f0abfc", isDark: true }),
  preset("forest", "Forest", "Dark · teal", { background: "#0b1712", accent: "#5eead4", secondary: "#facc15", isDark: true }),
  preset("midnight", "Midnight Amber", "Dark · amber", { background: "#0c1220", accent: "#fbbf24", secondary: "#60a5fa", isDark: true }),
];

export const DEFAULT_PALETTE: ExtractedPalette = {
  bgMain: "#0b0d10",
  bgSurface: "#11151b",
  bgElevated: "#171d25",
  accentPrimary: "#4ade9a",
  accentSecondary: "#f2b95c",
  textPrimary: "#f2f5f3",
  textMuted: "#96a3a9",
  isDark: true,
};

function hslTriplet(hex: string): string {
  const { h, s, l } = rgbToHsl(hexToRgb(hex));
  return `${h.toFixed(1)} ${(s * 100).toFixed(1)}% ${(l * 100).toFixed(1)}%`;
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
}

/** CSS custom properties for both the shell tokens and shadcn's HSL triplets. */
export function paletteCssVars(palette: ExtractedPalette): Record<string, string> {
  const border = shiftLightness(palette.bgElevated, palette.isDark ? 0.06 : -0.06);
  const borderMuted = shiftLightness(border, palette.isDark ? -0.02 : 0.03);
  const contrastOnAccent = ensureContrast(palette.isDark ? "#08120d" : "#ffffff", palette.accentPrimary, 4.5);
  return {
    "--app-bg": palette.bgMain,
    "--app-surface": palette.bgSurface,
    "--app-elevated": palette.bgElevated,
    "--app-border": border,
    "--app-accent": palette.accentPrimary,
    "--app-accent-ink": contrastOnAccent,
    "--app-accent-2": palette.accentSecondary,
    "--app-accent-soft": rgba(palette.accentPrimary, palette.isDark ? 0.14 : 0.12),
    "--app-accent-line": rgba(palette.accentPrimary, palette.isDark ? 0.36 : 0.3),
    "--app-text": palette.textPrimary,
    "--app-muted": palette.textMuted,
    "--app-glow": rgba(palette.accentPrimary, palette.isDark ? 0.3 : 0.18),

    "--background": hslTriplet(palette.bgMain),
    "--foreground": hslTriplet(palette.textPrimary),
    "--card": hslTriplet(palette.bgSurface),
    "--card-foreground": hslTriplet(palette.textPrimary),
    "--popover": hslTriplet(palette.bgElevated),
    "--popover-foreground": hslTriplet(palette.textPrimary),
    "--primary": hslTriplet(palette.accentPrimary),
    "--primary-foreground": hslTriplet(contrastOnAccent),
    "--secondary": hslTriplet(palette.bgElevated),
    "--secondary-foreground": hslTriplet(palette.textPrimary),
    "--muted": hslTriplet(palette.bgElevated),
    "--muted-foreground": hslTriplet(palette.textMuted),
    "--accent": hslTriplet(palette.bgElevated),
    "--accent-foreground": hslTriplet(palette.textPrimary),
    "--border": hslTriplet(border),
    "--input": hslTriplet(borderMuted),
    "--ring": hslTriplet(palette.accentPrimary),
    "--sidebar-background": hslTriplet(palette.bgSurface),
    "--sidebar-foreground": hslTriplet(palette.textPrimary),
    "--sidebar-primary": hslTriplet(palette.accentPrimary),
    "--sidebar-primary-foreground": hslTriplet(contrastOnAccent),
    "--sidebar-accent": hslTriplet(palette.bgElevated),
    "--sidebar-accent-foreground": hslTriplet(palette.textPrimary),
    "--sidebar-border": hslTriplet(border),
    "--sidebar-ring": hslTriplet(palette.accentPrimary),
  };
}

/* ------------------------------- banner styles ----------------------------- */

export type BannerStyleId = "theme" | "accent" | "dusk" | "paper";

export const BANNER_STYLES: Array<{ id: BannerStyleId; label: string }> = [
  { id: "theme", label: "Theme wash" },
  { id: "accent", label: "Accent glow" },
  { id: "dusk", label: "Dusk" },
  { id: "paper", label: "Paper" },
];

function toRgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;
}

/**
 * Banner background derived from the live palette, so it follows the theme
 * instead of being one fixed dark gradient. A stored custom CSS gradient is
 * still honoured.
 */
export function bannerGradient(palette: ExtractedPalette, style: string | null | undefined): string {
  if (style && style.includes("gradient(")) return style;
  switch (style as BannerStyleId) {
    case "accent":
      return `radial-gradient(130% 120% at 18% 0%, ${toRgba(palette.accentPrimary, 0.42)} 0%, ${palette.bgSurface} 55%, ${palette.bgMain} 100%)`;
    case "dusk":
      return `linear-gradient(130deg, ${palette.bgMain} 0%, ${toRgba(palette.accentSecondary, 0.28)} 55%, ${toRgba(palette.accentPrimary, 0.34)} 100%)`;
    case "paper":
      return `linear-gradient(120deg, ${palette.bgSurface} 0%, ${palette.bgElevated} 60%, ${toRgba(palette.accentPrimary, 0.18)} 100%)`;
    case "theme":
    default:
      return `linear-gradient(125deg, ${palette.bgElevated} 0%, ${palette.bgSurface} 45%, ${palette.bgMain} 100%)`;
  }
}

/** Runs the browser-only part (canvas sampling) on an uploaded image data URL. */
export async function extractPaletteFromImage(dataUrl: string): Promise<ExtractedPalette> {
  const image = await loadImage(dataUrl);
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return DEFAULT_PALETTE;
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  const pixels: Rgb[] = [];
  for (let index = 0; index < data.length; index += 4) {
    if (data[index + 3] < 16) continue;
    pixels.push({ r: data[index], g: data[index + 1], b: data[index + 2] });
  }
  return extractPaletteFromPixels(pixels);
}

/** Resizes and compresses an upload so it fits comfortably in localStorage. */
export async function toCompressedDataUrl(file: Blob, maxSize = 512): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const image = await loadImage(objectUrl);
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas is unavailable in this browser.");
    context.drawImage(image, 0, 0, width, height);
    const hasAlpha = file.type.includes("png") || file.type.includes("svg") || file.type.includes("webp");
    return canvas.toDataURL(hasAlpha ? "image/png" : "image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("That image could not be read."));
    image.src = src;
  });
}
