/**
 * Deliberate — canonical data model.
 *
 * Everything the app knows lives in one `AppState` object persisted under the
 * versioned key `app_state_v1`. UI components only read these types, so a
 * future cloud adapter can replace the storage layer without touching views.
 */

export type IntentCategory = "growth" | "neutral" | "junk";

export type MediaFormatTag = "Audio-Only" | "Deep Dive" | "Quick" | "Lecture" | "Workout";

export type MediaStatus = "Unwatched" | "In Progress" | "Mastered";

export type MediaType = "video" | "playlist";

export interface MediaItem {
  id: string;
  youtubeId: string;
  type: MediaType;
  title: string;
  channelTitle: string;
  thumbnailUrl: string;
  durationSeconds: number;
  intent: IntentCategory;
  formatTag: MediaFormatTag;
  status: MediaStatus;
  folderId: string | null;
  addedAt: string;
  lastWatchedAt: string | null;
  watchCount: number;
}

export interface PlaylistFolder {
  id: string;
  name: string;
  parentId: string | null;
  colorHex: string;
  iconEmoji: string;
  isPinned: boolean;
  defaultLoop: boolean;
  createdAt: string;
}

export interface CuratedChannel {
  id: string;
  channelUrl: string;
  handle: string;
  name: string;
  avatarUrl: string;
  customBio: string;
  tags: string[];
  defaultIntent: IntentCategory;
  pinnedVideoIds: string[];
  lastVisitedAt: string;
}

export type BlockRecurrence = "once" | "weekly";

export type BlockStatus = "upcoming" | "active" | "completed" | "missed" | "rescheduled";

export interface ScheduleBlock {
  id: string;
  title: string;
  targetType: "video" | "playlist";
  targetId: string;
  recurrence: BlockRecurrence;
  /** For `once` blocks, a local calendar date: `YYYY-MM-DD`. */
  dateISO?: string;
  /** For `weekly` blocks, 0 = Sunday … 6 = Saturday. */
  daysOfWeek?: number[];
  /** 24-hour `HH:mm`, interpreted in the device's local time. */
  startTime: string;
  endTime: string;
  focusObjective: string;
  notifyMinutesBefore: number;
  status: BlockStatus;
  completedDates: string[];
  createdAt: string;
}

export interface WatchLogEntry {
  id: string;
  mediaId: string;
  intent: IntentCategory;
  minutesWatched: number;
  wasOnSchedule: boolean;
  timestamp: string;
}

export interface CharacterAttributes {
  focus: number;
  discipline: number;
  clarity: number;
}

export interface CharacterStats {
  name: string;
  level: number;
  currentXP: number;
  xpToNextLevel: number;
  /** 0–100. */
  hp: number;
  attributes: CharacterAttributes;
  onScheduleStreak: number;
  longestStreak: number;
  watchLogs: WatchLogEntry[];
}

export type WidgetKey =
  | "character"
  | "todaySchedule"
  | "channelCatalog"
  | "playlists"
  | "ratioAnalytics"
  | "watchLog";

export interface ExtractedPalette {
  bgMain: string;
  bgSurface: string;
  bgElevated: string;
  accentPrimary: string;
  accentSecondary: string;
  textPrimary: string;
  textMuted: string;
  isDark: boolean;
}

export interface PaletteAdjustments {
  saturationMultiplier: number;
  brightnessOffset: number;
}

export interface ThemeAndProfileConfig {
  displayName: string;
  bioMantra: string;
  focusArcBadge: string;
  customIconDataUrl: string | null;
  customBannerDataUrl: string | null;
  /** "drawn" uses the illustrated companion; "image" uses `customCompanionDataUrl`. */
  companionMode: "drawn" | "image";
  customCompanionDataUrl: string | null;
  fontFamily: "sans" | "mono" | "serif";
  fontScale: "compact" | "default" | "large";
  customBannerGradient: string;
  extractedPalette: ExtractedPalette;
  paletteAdjustments: PaletteAdjustments;
  visibleWidgets: WidgetKey[];
}

export interface AppSettings {
  /** Public Piped/Invidious API bases tried in order for screen-off audio. */
  audioEndpoints: string[];
  notificationsEnabled: boolean;
  seededDemo: boolean;
  /** Latest notified occurrence keys, so a reminder fires once. */
  notifiedKeys: string[];
}

export interface PlayerPrefs {
  speed: number;
  volume: number;
  loopSingle: boolean;
  loopQueue: boolean;
  shuffle: boolean;
}

export interface SessionState {
  queue: string[];
  queueLabel: string;
  currentMediaId: string | null;
  screenOff: boolean;
}

export interface AppState {
  version: number;
  updatedAt: string;
  media: MediaItem[];
  folders: PlaylistFolder[];
  channels: CuratedChannel[];
  blocks: ScheduleBlock[];
  character: CharacterStats;
  theme: ThemeAndProfileConfig;
  settings: AppSettings;
  player: PlayerPrefs;
  session: SessionState;
}

export const ALL_WIDGETS: WidgetKey[] = [
  "character",
  "todaySchedule",
  "channelCatalog",
  "playlists",
  "ratioAnalytics",
  "watchLog",
];

export const WIDGET_LABELS: Record<WidgetKey, string> = {
  character: "Character & streak",
  todaySchedule: "Today's blocks",
  channelCatalog: "Channel catalog",
  playlists: "Pinned playlists",
  ratioAnalytics: "7-day ratio",
  watchLog: "Recent merit log",
};

export const INTENT_LABELS: Record<IntentCategory, string> = {
  growth: "Growth",
  neutral: "Neutral",
  junk: "Junk",
};

export const FORMAT_TAGS: MediaFormatTag[] = ["Audio-Only", "Deep Dive", "Quick", "Lecture", "Workout"];
export const MEDIA_STATUSES: MediaStatus[] = ["Unwatched", "In Progress", "Mastered"];
