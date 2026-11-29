import test from "node:test";
import assert from "node:assert/strict";
import {
  adjustPalette,
  contrastRatio,
  ensureContrast,
  extractPaletteFromPixels,
  hexToRgb,
  hslToHex,
  paletteCssVars,
  relativeLuminance,
  THEME_PRESETS,
  BANNER_STYLES,
  bannerGradient,
  derivePalette,
  rgbToHex,
  rgbToHsl,
} from "./palette.ts";
import { migrateState } from "../storage/migrations.ts";

const lightPixels = Array.from({ length: 400 }, () => ({ r: 248, g: 236, b: 220 }));
const neonPixels = [
  ...Array.from({ length: 400 }, () => ({ r: 12, g: 14, b: 22 })),
  ...Array.from({ length: 120 }, () => ({ r: 255, g: 60, b: 160 })),
];

test("colour conversions round-trip", () => {
  assert.deepEqual(hexToRgb("#0b0d10"), { r: 11, g: 13, b: 16 });
  assert.equal(rgbToHex({ r: 11, g: 13, b: 16 }), "#0b0d10");
  const hsl = rgbToHsl({ r: 11, g: 13, b: 16 });
  assert.ok(hsl.l < 0.1);
  assert.match(hslToHex(160, 0.7, 0.5), /^#[0-9a-f]{6}$/);
});

test("luminance and contrast behave as expected", () => {
  assert.ok(relativeLuminance("#ffffff") > 0.9);
  assert.ok(relativeLuminance("#000000") < 0.01);
  assert.ok(contrastRatio("#ffffff", "#000000") > 20);
  assert.equal(ensureContrast("#eeeeee", "#fdfdfd", 4.5) !== "#eeeeee", true);
  assert.ok(contrastRatio(ensureContrast("#eeeeee", "#fdfdfd", 4.5), "#fdfdfd") >= 4.5);
});

test("a pale icon yields a light theme with readable ink", () => {
  const palette = extractPaletteFromPixels(lightPixels);
  assert.equal(palette.isDark, false);
  assert.ok(contrastRatio(palette.textPrimary, palette.bgMain) >= 7);
  assert.ok(contrastRatio(palette.textMuted, palette.bgMain) >= 4.4);
});

test("a dark neon icon yields a dark theme and keeps its accent", () => {
  const palette = extractPaletteFromPixels(neonPixels);
  assert.equal(palette.isDark, true);
  assert.ok(contrastRatio(palette.textPrimary, palette.bgMain) >= 7);
  assert.notEqual(palette.accentPrimary.toLowerCase(), palette.bgMain.toLowerCase());
});

test("adjustments preserve accessible text", () => {
  const palette = extractPaletteFromPixels(neonPixels);
  const adjusted = adjustPalette(palette, { saturationMultiplier: 1.6, brightnessOffset: 0.06 });
  assert.ok(contrastRatio(adjusted.textPrimary, adjusted.bgMain) >= 7);
  assert.ok(contrastRatio(adjusted.textMuted, adjusted.bgMain) >= 4.4);
});

test("css variables expose shell and shadcn tokens", () => {
  const palette = extractPaletteFromPixels(neonPixels);
  const vars = paletteCssVars(palette);
  assert.equal(vars["--app-bg"], palette.bgMain);
  assert.match(vars["--background"], /^\d/);
  assert.ok(vars["--ring"]);
  assert.ok(vars["--app-accent-ink"]);
});

test("every shipped preset keeps text readable", () => {
  for (const preset of THEME_PRESETS) {
    const { palette } = preset;
    assert.ok(contrastRatio(palette.textPrimary, palette.bgMain) >= 7, `${preset.id} body text`);
    assert.ok(contrastRatio(palette.textMuted, palette.bgMain) >= 4.4, `${preset.id} muted text`);
    assert.ok(contrastRatio(palette.accentPrimary, palette.bgMain) >= 3, `${preset.id} accent`);
    assert.notEqual(palette.bgMain.toLowerCase(), palette.bgSurface.toLowerCase());
  }
});

test("custom base and accent colours derive a complete palette", () => {
  const light = derivePalette({ background: "#fdf6ec", accent: "#c2410c", isDark: false });
  assert.equal(light.isDark, false);
  assert.ok(relativeLuminance(light.bgMain) > 0.75);
  assert.ok(contrastRatio(light.textPrimary, light.bgMain) >= 7);

  const dark = derivePalette({ background: "#0b1a2a", accent: "#38bdf8", isDark: true });
  assert.equal(dark.isDark, true);
  assert.ok(relativeLuminance(dark.bgMain) < 0.08);
  assert.ok(contrastRatio(dark.textMuted, dark.bgMain) >= 4.4);
  assert.ok(rgbToHsl(hexToRgb(dark.accentPrimary)).s > 0.5);
});

test("switching mode from one base colour stays readable", () => {
  const base = derivePalette({ background: "#1b1b2f", accent: "#f472b6", isDark: true });
  const flipped = derivePalette({
    background: base.bgMain,
    accent: base.accentPrimary,
    secondary: base.accentSecondary,
    isDark: false,
  });
  assert.equal(flipped.isDark, false);
  assert.ok(contrastRatio(flipped.textPrimary, flipped.bgMain) >= 7);
  assert.ok(contrastRatio(flipped.accentPrimary, flipped.bgMain) >= 3);
});

test("banner gradients derive from the live palette", () => {
  const palette = derivePalette({ background: "#fbf3e6", accent: "#2f3a56", secondary: "#e2725b", isDark: false });
  const rendered = BANNER_STYLES.map((style) => bannerGradient(palette, style.id));
  assert.equal(new Set(rendered).size, BANNER_STYLES.length);
  for (const value of rendered) {
    assert.match(value, /gradient\(/);
    assert.ok(!value.includes("#0f1c18"));
  }
  assert.ok(rendered[0].includes(palette.bgMain));
  assert.equal(bannerGradient(palette, "linear-gradient(red, blue)"), "linear-gradient(red, blue)");
});

test("legacy fixed gradients migrate to the theme style", () => {
  const legacy = {
    version: 1,
    theme: { customBannerGradient: "linear-gradient(120deg, #0f1c18 0%, #16232b 45%, #1d1a12 100%)", companionMode: "chibi" },
  };
  const result = migrateState(legacy);
  assert.equal(result.state?.theme.customBannerGradient, "theme");
  assert.equal(result.state?.theme.companionMode, "drawn");
});
