import type { AppState, CharacterStats, ScheduleBlock, ThemeAndProfileConfig } from "../../types/schema.ts";
import { DEFAULT_PALETTE } from "../theme/palette.ts";
import { xpForLevel } from "../merit.ts";
import { dateKey } from "../format.ts";
import { uid } from "../id.ts";

export const SCHEMA_VERSION = 1;

export const AUDIO_ENDPOINTS = [
  "https://pipedapi.kavin.rocks",
  "https://pipedapi.adminforge.de",
  "https://api.piped.private.coffee",
];

export function defaultTheme(): ThemeAndProfileConfig {
  return {
    displayName: "Your name",
    bioMantra: "Watch on purpose, not by accident.",
    focusArcBadge: "Deep Work Arc",
    customIconDataUrl: null,
    customBannerDataUrl: null,
    companionMode: "chibi",
    customCompanionDataUrl: null,
    customBannerGradient: "linear-gradient(120deg, #0f1c18 0%, #16232b 45%, #1d1a12 100%)",
    extractedPalette: { ...DEFAULT_PALETTE },
    paletteAdjustments: { saturationMultiplier: 1, brightnessOffset: 0 },
    visibleWidgets: ["character", "todaySchedule", "channelCatalog", "playlists", "ratioAnalytics", "watchLog"],
  };
}

export function defaultCharacter(name = "Arc"): CharacterStats {
  return {
    name,
    level: 1,
    currentXP: 0,
    xpToNextLevel: xpForLevel(1),
    hp: 100,
    attributes: { focus: 45, discipline: 30, clarity: 50 },
    onScheduleStreak: 0,
    longestStreak: 0,
    watchLogs: [],
  };
}

export function emptyState(): AppState {
  return {
    version: SCHEMA_VERSION,
    updatedAt: new Date(0).toISOString(),
    media: [],
    folders: [],
    channels: [],
    blocks: [],
    character: defaultCharacter(),
    theme: defaultTheme(),
    settings: {
      audioEndpoints: [...AUDIO_ENDPOINTS],
      notificationsEnabled: false,
      seededDemo: false,
      notifiedKeys: [],
    },
    player: { speed: 1, volume: 0.8, loopSingle: false, loopQueue: false, shuffle: false },
    session: { queue: [], queueLabel: "", currentMediaId: null, screenOff: false },
  };
}

/** Clear cached programme data while keeping the person's identity/theme. */
export function clearedState(previous: AppState): AppState {
  return {
    ...emptyState(),
    theme: previous.theme,
    character: { ...defaultCharacter(previous.character.name) },
    settings: { ...previous.settings, seededDemo: false, notifiedKeys: [] },
    player: previous.player,
  };
}

/**
 * Demo vault: a real, usable starting library so the dashboard can be judged.
 * Everything here is removable with "Reset to demo / Clear everything".
 */
export function demoState(now = new Date()): AppState {
  const base = emptyState();
  const iso = (offsetDays: number, hour = 9) => {
    const date = new Date(now);
    date.setDate(date.getDate() + offsetDays);
    date.setHours(hour, 0, 0, 0);
    return date.toISOString();
  };
  const academics = "folder_academics";
  const cs = "folder_cs";
  const languages = "folder_languages";
  const mandarin = "folder_mandarin";

  const media: AppState["media"] = [
    {
      id: "media_nn",
      youtubeId: "aircAruvnKk",
      type: "video",
      title: "But what is a neural network?",
      channelTitle: "3Blue1Brown",
      thumbnailUrl: "https://i.ytimg.com/vi/aircAruvnKk/mqdefault.jpg",
      durationSeconds: 1140,
      intent: "growth",
      formatTag: "Lecture",
      status: "In Progress",
      folderId: cs,
      addedAt: iso(-12),
      lastWatchedAt: iso(-1, 7),
      watchCount: 2,
    },
    {
      id: "media_gradient",
      youtubeId: "IHZwWFHWa-w",
      type: "video",
      title: "Gradient descent, how neural networks learn",
      channelTitle: "3Blue1Brown",
      thumbnailUrl: "https://i.ytimg.com/vi/IHZwWFHWa-w/mqdefault.jpg",
      durationSeconds: 1260,
      intent: "growth",
      formatTag: "Deep Dive",
      status: "Unwatched",
      folderId: cs,
      addedAt: iso(-11),
      lastWatchedAt: null,
      watchCount: 0,
    },
    {
      id: "media_calculus",
      youtubeId: "WUvTyaaNkzM",
      type: "video",
      title: "The essence of calculus",
      channelTitle: "3Blue1Brown",
      thumbnailUrl: "https://i.ytimg.com/vi/WUvTyaaNkzM/mqdefault.jpg",
      durationSeconds: 1020,
      intent: "growth",
      formatTag: "Lecture",
      status: "Mastered",
      folderId: academics,
      addedAt: iso(-20),
      lastWatchedAt: iso(-4, 20),
      watchCount: 3,
    },
    {
      id: "media_fourier",
      youtubeId: "r6sGWTCMz2k",
      type: "video",
      title: "But what is a Fourier series?",
      channelTitle: "3Blue1Brown",
      thumbnailUrl: "https://i.ytimg.com/vi/r6sGWTCMz2k/mqdefault.jpg",
      durationSeconds: 1260,
      intent: "growth",
      formatTag: "Audio-Only",
      status: "Unwatched",
      folderId: mandarin,
      addedAt: iso(-6),
      lastWatchedAt: null,
      watchCount: 0,
    },
    {
      id: "media_fourier_transform",
      youtubeId: "spUNpyF58BY",
      type: "video",
      title: "But what is the Fourier transform?",
      channelTitle: "3Blue1Brown",
      thumbnailUrl: "https://i.ytimg.com/vi/spUNpyF58BY/mqdefault.jpg",
      durationSeconds: 1200,
      intent: "neutral",
      formatTag: "Audio-Only",
      status: "Unwatched",
      folderId: languages,
      addedAt: iso(-3),
      lastWatchedAt: null,
      watchCount: 0,
    },
  ];

  const folders: AppState["folders"] = [
    {
      id: academics,
      name: "Academics",
      parentId: null,
      colorHex: "#4ade9a",
      iconEmoji: "📚",
      isPinned: true,
      defaultLoop: false,
      createdAt: iso(-30),
    },
    {
      id: cs,
      name: "CS & AI",
      parentId: academics,
      colorHex: "#63b3ed",
      iconEmoji: "🧠",
      isPinned: true,
      defaultLoop: true,
      createdAt: iso(-30),
    },
    {
      id: languages,
      name: "Languages",
      parentId: null,
      colorHex: "#f2b95c",
      iconEmoji: "🌏",
      isPinned: false,
      defaultLoop: false,
      createdAt: iso(-24),
    },
    {
      id: mandarin,
      name: "Mandarin Immersion",
      parentId: languages,
      colorHex: "#f2b95c",
      iconEmoji: "🀄",
      isPinned: false,
      defaultLoop: true,
      createdAt: iso(-24),
    },
  ];

  const channels: AppState["channels"] = [
    {
      id: "channel_3b1b",
      channelUrl: "https://www.youtube.com/@3blue1brown",
      handle: "@3blue1brown",
      name: "3Blue1Brown",
      avatarUrl: "",
      customBio: "Math, animated. Perfect for the 07:00 deep-work slot with notes open.",
      tags: ["math", "ai", "visual"],
      defaultIntent: "growth",
      pinnedVideoIds: ["media_nn", "media_gradient"],
      lastVisitedAt: iso(-1, 7),
    },
    {
      id: "channel_lab",
      channelUrl: "https://www.youtube.com/@3blue1brown",
      handle: "@3blue1brown",
      name: "Language Lab (demo entry)",
      avatarUrl: "",
      customBio: "A second demo channel so the catalog strip shows a real list. Replace it with yours.",
      tags: ["mandarin", "listening"],
      defaultIntent: "neutral",
      pinnedVideoIds: ["media_fourier"],
      lastVisitedAt: iso(-2, 8),
    },
  ];

  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const blocks: ScheduleBlock[] = [
    {
      id: uid("block"),
      title: "CS & AI deep work",
      targetType: "playlist",
      targetId: cs,
      recurrence: "weekly",
      daysOfWeek: [1, 3, 5],
      startTime: "07:00",
      endTime: "07:45",
      focusObjective: "One lecture, notes in the margin, no second screen.",
      notifyMinutesBefore: 5,
      status: "upcoming",
      completedDates: [],
      createdAt: iso(-10),
    },
    {
      id: uid("block"),
      title: "Fourier review",
      targetType: "video",
      targetId: "media_fourier",
      recurrence: "once",
      dateISO: dateKey(tomorrow),
      startTime: "20:00",
      endTime: "20:30",
      focusObjective: "Watch at 1.25x and summarise the transform in five lines.",
      notifyMinutesBefore: 15,
      status: "upcoming",
      completedDates: [],
      createdAt: iso(-2),
    },
  ];

  const logs: CharacterStats["watchLogs"] = [
    { id: uid("log"), mediaId: "media_nn", intent: "growth", minutesWatched: 38, wasOnSchedule: true, timestamp: iso(-1, 7) },
    { id: uid("log"), mediaId: "media_gradient", intent: "growth", minutesWatched: 45, wasOnSchedule: true, timestamp: iso(-2, 7) },
    { id: uid("log"), mediaId: "media_calculus", intent: "growth", minutesWatched: 32, wasOnSchedule: false, timestamp: iso(-2, 20) },
    { id: uid("log"), mediaId: "media_fourier", intent: "neutral", minutesWatched: 12, wasOnSchedule: false, timestamp: iso(-3, 21) },
    { id: uid("log"), mediaId: "media_nn", intent: "growth", minutesWatched: 25, wasOnSchedule: true, timestamp: iso(-4, 7) },
    { id: uid("log"), mediaId: "media_fourier_transform", intent: "junk", minutesWatched: 9, wasOnSchedule: false, timestamp: iso(-5, 23) },
    { id: uid("log"), mediaId: "media_calculus", intent: "growth", minutesWatched: 20, wasOnSchedule: true, timestamp: iso(0, 7) },
  ];

  return {
    ...base,
    media,
    folders,
    channels,
    blocks,
    character: {
      name: "Arc",
      level: 3,
      currentXP: 40,
      xpToNextLevel: xpForLevel(3),
      hp: 82,
      attributes: { focus: 71, discipline: 44, clarity: 66 },
      onScheduleStreak: 2,
      longestStreak: 6,
      watchLogs: logs,
    },
    settings: { ...base.settings, seededDemo: true },
    session: { queue: ["media_nn", "media_gradient"], queueLabel: "CS & AI", currentMediaId: null, screenOff: false },
  };
}
