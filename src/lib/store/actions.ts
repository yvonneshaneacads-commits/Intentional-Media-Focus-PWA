"use client";

import type {
  AppSettings,
  AppState,
  BlockRecurrence,
  CuratedChannel,
  IntentCategory,
  MediaFormatTag,
  MediaItem,
  PaletteAdjustments,
  PlaylistFolder,
  ScheduleBlock,
  SessionState,
  ThemeAndProfileConfig,
  WidgetKey,
} from "../../types/schema.ts";
import { ALL_WIDGETS } from "../../types/schema.ts";
import { getAppSnapshot, updateAppState, replaceAppState } from "./app-store.ts";
import { uid } from "../id.ts";
import { dateKey } from "../format.ts";
import { thumbnailUrl } from "../youtube.ts";
import {
  applyScheduledCompletion,
  applyWatchMinute,
  nextStreak,
  recomputeAttributes,
} from "../merit.ts";
import { clearedState, demoState, emptyState } from "../storage/defaults.ts";
import { parseBackup } from "../storage/migrations.ts";
import { latestCompletedDate } from "../schedule.ts";
import { applyThemeToDocument } from "../theme/apply.ts";
import { toast } from "sonner";

/* ---------------------------------- theme --------------------------------- */

export function patchTheme(patch: Partial<ThemeAndProfileConfig>): void {
  updateAppState((state) => {
    const theme = { ...state.theme, ...patch };
    applyThemeToDocument(theme);
    return { ...state, theme };
  });
}

export function patchPaletteAdjustments(patch: Partial<PaletteAdjustments>): void {
  updateAppState((state) => {
    const theme = {
      ...state.theme,
      paletteAdjustments: { ...state.theme.paletteAdjustments, ...patch },
    };
    applyThemeToDocument(theme);
    return { ...state, theme };
  });
}

export function resetTheme(): void {
  patchTheme({
    extractedPalette: emptyState().theme.extractedPalette,
    paletteAdjustments: { saturationMultiplier: 1, brightnessOffset: 0 },
  });
}

export function setVisibleWidgets(widgets: WidgetKey[]): void {
  const ordered = ALL_WIDGETS.filter((widget) => widgets.includes(widget));
  patchTheme({ visibleWidgets: ordered.length ? ordered : ALL_WIDGETS });
}

export function moveWidget(widget: WidgetKey, direction: -1 | 1): void {
  updateAppState((state) => {
    const widgets = [...state.theme.visibleWidgets];
    const index = widgets.indexOf(widget);
    const next = index + direction;
    if (index < 0 || next < 0 || next >= widgets.length) return state;
    [widgets[index], widgets[next]] = [widgets[next], widgets[index]];
    return { ...state, theme: { ...state.theme, visibleWidgets: widgets } };
  });
}

/* --------------------------------- library -------------------------------- */

export function addFolder(input: { name: string; parentId?: string | null; colorHex?: string; iconEmoji?: string }): string {
  const id = uid("folder");
  updateAppState((state) => {
    const folder: PlaylistFolder = {
      id,
      name: input.name.trim() || "New folder",
      parentId: input.parentId ?? null,
      colorHex: input.colorHex ?? state.theme.extractedPalette.accentPrimary,
      iconEmoji: input.iconEmoji ?? "🎧",
      isPinned: false,
      defaultLoop: false,
      createdAt: new Date().toISOString(),
    };
    return { ...state, folders: [...state.folders, folder] };
  });
  return id;
}

export function updateFolder(id: string, patch: Partial<PlaylistFolder>): void {
  updateAppState((state) => ({
    ...state,
    folders: state.folders.map((folder) => (folder.id === id ? { ...folder, ...patch } : folder)),
  }));
}

export function deleteFolder(id: string): void {
  updateAppState((state) => {
    const remove = new Set<string>([id]);
    let changed = true;
    while (changed) {
      changed = false;
      for (const folder of state.folders) {
        if (folder.parentId && remove.has(folder.parentId) && !remove.has(folder.id)) {
          remove.add(folder.id);
          changed = true;
        }
      }
    }
    return {
      ...state,
      folders: state.folders.filter((folder) => !remove.has(folder.id)),
      media: state.media.map((item) => (item.folderId && remove.has(item.folderId) ? { ...item, folderId: null } : item)),
      blocks: state.blocks.filter((block) => !(block.targetType === "playlist" && remove.has(block.targetId))),
    };
  });
}

export function addMedia(input: {
  youtubeId: string;
  type?: MediaItem["type"];
  title?: string;
  channelTitle?: string;
  durationSeconds?: number;
  intent?: IntentCategory;
  formatTag?: MediaFormatTag;
  folderId?: string | null;
}): string {
  const id = uid("media");
  updateAppState((state) => {
    const item: MediaItem = {
      id,
      youtubeId: input.youtubeId,
      type: input.type ?? "video",
      title: input.title?.trim() || "Untitled item",
      channelTitle: input.channelTitle?.trim() || "YouTube",
      thumbnailUrl: thumbnailUrl(input.youtubeId),
      durationSeconds: input.durationSeconds ?? 0,
      intent: input.intent ?? "growth",
      formatTag: input.formatTag ?? "Deep Dive",
      status: "Unwatched",
      folderId: input.folderId ?? null,
      addedAt: new Date().toISOString(),
      lastWatchedAt: null,
      watchCount: 0,
    };
    return { ...state, media: [item, ...state.media] };
  });
  return id;
}

export function updateMedia(id: string, patch: Partial<MediaItem>): void {
  updateAppState((state) => ({
    ...state,
    media: state.media.map((item) => (item.id === id ? { ...item, ...patch } : item)),
  }));
}

export function deleteMedia(id: string): void {
  updateAppState((state) => ({
    ...state,
    media: state.media.filter((item) => item.id !== id),
    blocks: state.blocks.filter((block) => !(block.targetType === "video" && block.targetId === id)),
    channels: state.channels.map((channel) => ({
      ...channel,
      pinnedVideoIds: channel.pinnedVideoIds.filter((videoId) => videoId !== id),
    })),
    session: {
      ...state.session,
      queue: state.session.queue.filter((queued) => queued !== id),
      currentMediaId: state.session.currentMediaId === id ? null : state.session.currentMediaId,
    },
  }));
}

/* --------------------------------- channels ------------------------------- */

export function addChannel(input: {
  channelUrl: string;
  handle?: string;
  name: string;
  avatarUrl?: string;
  customBio?: string;
  tags?: string[];
  defaultIntent?: IntentCategory;
}): string {
  const id = uid("channel");
  updateAppState((state) => {
    const channel: CuratedChannel = {
      id,
      channelUrl: input.channelUrl,
      handle: input.handle ?? "",
      name: input.name.trim() || "New channel",
      avatarUrl: input.avatarUrl ?? "",
      customBio: input.customBio ?? "",
      tags: input.tags ?? [],
      defaultIntent: input.defaultIntent ?? "growth",
      pinnedVideoIds: [],
      lastVisitedAt: new Date().toISOString(),
    };
    return { ...state, channels: [channel, ...state.channels] };
  });
  return id;
}

export function updateChannel(id: string, patch: Partial<CuratedChannel>): void {
  updateAppState((state) => ({
    ...state,
    channels: state.channels.map((channel) => (channel.id === id ? { ...channel, ...patch } : channel)),
  }));
}

export function deleteChannel(id: string): void {
  updateAppState((state) => ({ ...state, channels: state.channels.filter((channel) => channel.id !== id) }));
}

/* --------------------------------- schedule ------------------------------- */

export type NewBlockInput = {
  title: string;
  targetType: ScheduleBlock["targetType"];
  targetId: string;
  recurrence: BlockRecurrence;
  dateISO?: string;
  daysOfWeek?: number[];
  startTime: string;
  endTime: string;
  focusObjective?: string;
  notifyMinutesBefore?: number;
};

export function addBlock(input: NewBlockInput): string {
  const id = uid("block");
  updateAppState((state) => {
    const block: ScheduleBlock = {
      id,
      title: input.title.trim() || "Focus block",
      targetType: input.targetType,
      targetId: input.targetId,
      recurrence: input.recurrence,
      dateISO: input.recurrence === "once" ? input.dateISO : undefined,
      daysOfWeek: input.recurrence === "weekly" ? input.daysOfWeek ?? [] : undefined,
      startTime: input.startTime,
      endTime: input.endTime,
      focusObjective: input.focusObjective?.trim() ?? "",
      notifyMinutesBefore: input.notifyMinutesBefore ?? 5,
      status: "upcoming",
      completedDates: [],
      createdAt: new Date().toISOString(),
    };
    return { ...state, blocks: [...state.blocks, block] };
  });
  return id;
}

export function updateBlock(id: string, patch: Partial<ScheduleBlock>): void {
  updateAppState((state) => ({
    ...state,
    blocks: state.blocks.map((block) => (block.id === id ? { ...block, ...patch } : block)),
  }));
}

export function rescheduleBlock(id: string, patch: Pick<Partial<ScheduleBlock>, "dateISO" | "startTime" | "endTime" | "daysOfWeek">): void {
  updateBlock(id, { ...patch, status: "rescheduled" });
}

export function deleteBlock(id: string): void {
  updateAppState((state) => ({ ...state, blocks: state.blocks.filter((block) => block.id !== id) }));
}

/** Marks an occurrence complete and awards the on-schedule merit loop. */
export function completeBlock(id: string, key = dateKey(new Date())): boolean {
  let awarded = false;
  updateAppState((state) => {
    const block = state.blocks.find((candidate) => candidate.id === id);
    if (!block || block.completedDates.includes(key)) return state;
    const previousLast = latestCompletedDate(state.blocks);
    const streak = nextStreak(state.character.onScheduleStreak, previousLast, key);
    const blocks = state.blocks.map((candidate) =>
      candidate.id === id
        ? {
            ...candidate,
            completedDates: [...candidate.completedDates, key],
            status: candidate.recurrence === "once" ? ("completed" as const) : candidate.status,
          }
        : candidate,
    );
    awarded = true;
    return {
      ...state,
      blocks,
      character: applyScheduledCompletion(state.character, streak),
    };
  });
  return awarded;
}

export function renameCharacter(name: string): void {
  updateAppState((state) => ({ ...state, character: { ...state.character, name: name.slice(0, 40) } }));
}

/* --------------------------------- playback ------------------------------- */

export function startPlayback(mediaId: string): void {
  updateAppState((state) => ({
    ...state,
    media: state.media.map((item) =>
      item.id === mediaId
        ? {
            ...item,
            lastWatchedAt: new Date().toISOString(),
            watchCount: item.watchCount + 1,
            status: item.status === "Mastered" ? item.status : ("In Progress" as const),
          }
        : item,
    ),
    session: { ...state.session, currentMediaId: mediaId },
  }));
}

export function recordWatchMinute(mediaId: string, intent: IntentCategory, wasOnSchedule: boolean): void {
  updateAppState((state) => {
    const now = new Date();
    const entry = {
      id: uid("log"),
      mediaId,
      intent,
      minutesWatched: 1,
      wasOnSchedule,
      timestamp: now.toISOString(),
    };
    const logs = [entry, ...state.character.watchLogs].slice(0, 500);
    const watched = applyWatchMinute(state.character, intent, wasOnSchedule);
    const character = recomputeAttributes({ ...watched, watchLogs: logs }, now);
    return {
      ...state,
      character,
      media: state.media.map((item) =>
        item.id === mediaId ? { ...item, lastWatchedAt: now.toISOString() } : item,
      ),
    };
  });
}

export function setSession(patch: Partial<SessionState>): void {
  updateAppState((state) => ({ ...state, session: { ...state.session, ...patch } }));
}

export function setQueue(queue: string[], label: string): void {
  setSession({ queue, queueLabel: label });
}

export function setPlayerPrefs(patch: Partial<AppState["player"]>): void {
  updateAppState((state) => ({ ...state, player: { ...state.player, ...patch } }));
}

/* --------------------------------- settings -------------------------------- */

export function patchSettings(patch: Partial<AppSettings>): void {
  updateAppState((state) => ({ ...state, settings: { ...state.settings, ...patch } }));
}

export function markNotified(keys: string[]): void {
  updateAppState((state) => ({
    ...state,
    settings: {
      ...state.settings,
      notifiedKeys: [...state.settings.notifiedKeys, ...keys].slice(-300),
    },
  }));
}

/* ------------------------------ backup / reset ----------------------------- */

export function exportBackup(): string {
  return JSON.stringify(
    {
      app: "deliberate",
      exportedAt: new Date().toISOString(),
      state: getCurrentState(),
    },
    null,
    2,
  );
}

export function importBackup(text: string): { ok: boolean; error: string | null } {
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    return { ok: false, error: "That file is not valid JSON." };
  }
  const candidate = payload && typeof payload === "object" && "state" in (payload as Record<string, unknown>)
    ? (payload as { state: unknown }).state
    : payload;
  const result = parseBackup(JSON.stringify(candidate));
  if (!result.state) return { ok: false, error: result.error ?? "This backup could not be read." };
  replaceAppState(result.state);
  toast.success("Backup restored.");
  return { ok: true, error: null };
}

export function clearAllData(): void {
  replaceAppState({ ...clearedState(getCurrentState()), settings: { ...getCurrentState().settings, seededDemo: false } });
}

export function loadDemoData(): void {
  const current = getCurrentState();
  const demo = demoState();
  replaceAppState({
    ...demo,
    theme: { ...current.theme, displayName: demo.theme.displayName },
    settings: { ...demo.settings, audioEndpoints: current.settings.audioEndpoints },
  });
}

function getCurrentState(): AppState {
  return getAppSnapshot();
}
