import type { AppState } from "../../types/schema.ts";
import { ALL_WIDGETS } from "../../types/schema.ts";
import { SCHEMA_VERSION, defaultCharacter, defaultTheme, emptyState } from "./defaults.ts";
import { DEFAULT_PALETTE } from "../theme/palette.ts";

/**
 * Versioned migration on load. Version 1 is the first shipped schema; the
 * function already normalises partial/older payloads defensively so a future
 * `app_state_v2` only needs a new case here.
 */
export function migrateState(raw: unknown): { state: AppState | null; error: string | null } {
  if (!raw || typeof raw !== "object") return { state: null, error: "This file is not a Deliberate backup." };
  const input = raw as Partial<AppState> & { version?: number };
  if (typeof input.version === "number" && input.version > SCHEMA_VERSION) {
    return { state: null, error: "This backup was made by a newer version of the app." };
  }

  const base = emptyState();
  const theme = { ...defaultTheme(), ...(input.theme ?? {}) };
  const widgets = Array.isArray(theme.visibleWidgets)
    ? ALL_WIDGETS.filter((widget) => theme.visibleWidgets.includes(widget))
    : base.theme.visibleWidgets;

  const state: AppState = {
    ...base,
    ...input,
    version: SCHEMA_VERSION,
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : new Date().toISOString(),
    media: Array.isArray(input.media) ? input.media : [],
    folders: Array.isArray(input.folders) ? input.folders : [],
    channels: Array.isArray(input.channels) ? input.channels : [],
    blocks: Array.isArray(input.blocks) ? input.blocks : [],
    character: { ...defaultCharacter(), ...(input.character ?? {}) },
    theme: {
      ...theme,
      companionMode: theme.companionMode === "image" && theme.customCompanionDataUrl ? "image" : "drawn",
      customBannerGradient:
        typeof theme.customBannerGradient === "string" && !theme.customBannerGradient.includes("gradient(")
          ? theme.customBannerGradient
          : "theme",
      fontFamily: ["sans", "mono", "serif"].includes(theme.fontFamily) ? theme.fontFamily : "sans",
      fontScale: ["compact", "default", "large"].includes(theme.fontScale) ? theme.fontScale : "default",
      extractedPalette: { ...DEFAULT_PALETTE, ...(theme.extractedPalette ?? {}) },
      paletteAdjustments: { saturationMultiplier: 1, brightnessOffset: 0, ...(theme.paletteAdjustments ?? {}) },
      visibleWidgets: widgets.length ? widgets : base.theme.visibleWidgets,
    },
    settings: { ...base.settings, ...(input.settings ?? {}) },
    player: { ...base.player, ...(input.player ?? {}) },
    session: { ...base.session, ...(input.session ?? {}) },
  };

  if (!Array.isArray(state.character.watchLogs)) state.character.watchLogs = [];
  state.blocks = state.blocks.map((block) => ({
    ...block,
    completedDates: Array.isArray(block.completedDates) ? block.completedDates : [],
    daysOfWeek: Array.isArray(block.daysOfWeek) ? block.daysOfWeek : [],
    notifyMinutesBefore: typeof block.notifyMinutesBefore === "number" ? block.notifyMinutesBefore : 5,
  }));

  return { state, error: null };
}

export function parseBackup(text: string): { state: AppState | null; error: string | null } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { state: null, error: "That file is not valid JSON." };
  }
  return migrateState(parsed);
}
