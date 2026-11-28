import type { MediaItem, ScheduleBlock } from "../types/schema.ts";
import { dateKey } from "./format.ts";

export const GRACE_MINUTES = 10;
const DAY_MS = 86_400_000;

export type Occurrence = {
  block: ScheduleBlock;
  dateKey: string;
  start: Date;
  end: Date;
};

export function timeToMinutes(hhmm: string): number {
  const [hour, minute] = hhmm.split(":").map((part) => Number.parseInt(part, 10));
  return (Number.isNaN(hour) ? 0 : hour) * 60 + (Number.isNaN(minute) ? 0 : minute);
}

export function blockMinutes(block: Pick<ScheduleBlock, "startTime" | "endTime">): number {
  const diff = timeToMinutes(block.endTime) - timeToMinutes(block.startTime);
  return diff > 0 ? diff : diff + 24 * 60;
}

export function occurrenceForDate(block: ScheduleBlock, date: Date): Occurrence | null {
  if (block.recurrence === "once") {
    if (block.dateISO !== dateKey(date)) return null;
  } else if (!(block.daysOfWeek ?? []).includes(date.getDay())) {
    return null;
  }
  const startMinutes = timeToMinutes(block.startTime);
  const endMinutes = timeToMinutes(block.endTime);
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, startMinutes, 0, 0);
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, endMinutes, 0, 0);
  if (end <= start) end.setDate(end.getDate() + 1);
  return { block, dateKey: dateKey(date), start, end };
}

export function occurrencesForDate(blocks: ScheduleBlock[], date: Date): Occurrence[] {
  return blocks
    .map((block) => occurrenceForDate(block, date))
    .filter((occurrence): occurrence is Occurrence => Boolean(occurrence))
    .sort((a, b) => a.start.getTime() - b.start.getTime());
}

export function occurrencesInRange(blocks: ScheduleBlock[], from: Date, to: Date): Occurrence[] {
  const occurrences: Occurrence[] = [];
  const cursor = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  const limit = Math.min(400, Math.ceil((to.getTime() - cursor.getTime()) / DAY_MS) + 1);
  for (let index = 0; index < limit; index += 1) {
    occurrences.push(...occurrencesForDate(blocks, cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return occurrences.sort((a, b) => a.start.getTime() - b.start.getTime());
}

export type BlockWindow = {
  state: "upcoming" | "open" | "ended";
  occurrence: Occurrence | null;
  msUntilOpen: number;
  msUntilEnd: number;
};

export function blockWindow(block: ScheduleBlock, now = new Date()): BlockWindow {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const to = new Date(now.getTime() + 21 * DAY_MS);
  const candidates = occurrencesInRange([block], from, to).filter((occurrence) => occurrence.end.getTime() >= now.getTime());
  const occurrence = candidates[0] ?? null;
  if (!occurrence) return { state: "ended", occurrence: null, msUntilOpen: 0, msUntilEnd: 0 };
  const opensAt = occurrence.start.getTime() - GRACE_MINUTES * 60_000;
  if (now.getTime() < opensAt) {
    return { state: "upcoming", occurrence, msUntilOpen: opensAt - now.getTime(), msUntilEnd: occurrence.end.getTime() - now.getTime() };
  }
  return { state: "open", occurrence, msUntilOpen: 0, msUntilEnd: Math.max(0, occurrence.end.getTime() - now.getTime()) };
}

/** Earliest occurrence that has not ended yet, within the next two weeks. */
export function nextOccurrence(block: ScheduleBlock, now = new Date(), horizonDays = 14): Occurrence | null {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const to = new Date(now.getTime() + horizonDays * DAY_MS);
  return occurrencesInRange([block], from, to).find((occurrence) => occurrence.end.getTime() >= now.getTime()) ?? null;
}

export function isCompleted(block: ScheduleBlock, key: string): boolean {
  return block.completedDates.includes(key);
}

export function targetMedia(block: ScheduleBlock, media: MediaItem[]): MediaItem | null {
  if (block.targetType === "video") return media.find((item) => item.id === block.targetId) ?? null;
  return null;
}

export function folderMedia(block: ScheduleBlock, media: MediaItem[], folders: { id: string; parentId: string | null }[]): MediaItem[] {
  const ids = new Set<string>([block.targetId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const folder of folders) {
      if (folder.parentId && ids.has(folder.parentId) && !ids.has(folder.id)) {
        ids.add(folder.id);
        changed = true;
      }
    }
  }
  return media.filter((item) => item.folderId && ids.has(item.folderId));
}

export function blockMediaIds(
  block: ScheduleBlock,
  media: MediaItem[],
  folders: { id: string; parentId: string | null }[],
): string[] {
  if (block.targetType === "video") return block.targetId ? [block.targetId] : [];
  return folderMedia(block, media, folders).map((item) => item.id);
}

export type MediaLock = { block: ScheduleBlock; occurrence: Occurrence; state: "upcoming" | "open" };

/**
 * Media tied to a block that has not happened yet (or is happening now) is
 * locked outside its window. Completed occurrences unlock the item again.
 */
export function mediaLocks(
  blocks: ScheduleBlock[],
  media: MediaItem[],
  folders: { id: string; parentId: string | null }[],
  now = new Date(),
): Record<string, MediaLock> {
  const locks: Record<string, MediaLock> = {};
  for (const block of blocks) {
    if (block.status === "completed" && block.recurrence === "once") continue;
    const window = blockWindow(block, now);
    if (window.state === "ended" || !window.occurrence) continue;
    if (isCompleted(block, window.occurrence.dateKey)) continue;
    for (const id of blockMediaIds(block, media, folders)) {
      const existing = locks[id];
      if (!existing || existing.occurrence.start.getTime() > window.occurrence.start.getTime()) {
        locks[id] = { block, occurrence: window.occurrence, state: window.state };
      }
    }
  }
  return locks;
}

export function missedRecently(blocks: ScheduleBlock[], now = new Date()): boolean {
  const from = new Date(now.getTime() - 2 * DAY_MS);
  const occurrences = occurrencesInRange(blocks, from, now);
  return occurrences.some(
    (occurrence) => occurrence.end.getTime() < now.getTime() && occurrence.end.getTime() > now.getTime() - DAY_MS && !isCompleted(occurrence.block, occurrence.dateKey),
  );
}

export function completedDates(blocks: ScheduleBlock[]): Set<string> {
  const dates = new Set<string>();
  for (const block of blocks) {
    for (const key of block.completedDates) dates.add(key);
  }
  return dates;
}

export function latestCompletedDate(blocks: ScheduleBlock[]): string | null {
  const dates = [...completedDates(blocks)].sort();
  return dates.length ? dates[dates.length - 1] : null;
}

export function lastCompletedBlockKey(blocks: ScheduleBlock[], key: string): ScheduleBlock | null {
  return blocks.find((block) => block.completedDates.includes(key)) ?? null;
}

/** Calendar grid (Sunday-first) for a month, padded to full weeks. */
export function monthGrid(month: Date): Date[][] {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first);
  start.setDate(start.getDate() - start.getDay());
  const weeks: Date[][] = [];
  const cursor = new Date(start);
  for (let week = 0; week < 6; week += 1) {
    const days: Date[] = [];
    for (let day = 0; day < 7; day += 1) {
      days.push(new Date(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(days);
  }
  return weeks;
}

function icsDate(date: Date): string {
  const pad = (value: number) => value.toString().padStart(2, "0");
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`;
}

function icsEscape(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

const ICS_DAY = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

/** One calendar file per block, with its lead-time alarm so phones notify natively. */
export function buildICS(block: ScheduleBlock, now = new Date()): string {
  const start = block.recurrence === "once" && block.dateISO
    ? new Date(`${block.dateISO}T${block.startTime}:00`)
    : new Date(`${dateKey(now)}T${block.startTime}:00`);
  const end = new Date(start.getTime() + blockMinutes(block) * 60_000);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Deliberate//Intentional Watch PWA//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${block.id}@deliberate.app`,
    `DTSTAMP:${icsDate(now)}`,
    `DTSTART:${icsDate(start)}`,
    `DTEND:${icsDate(end)}`,
    `SUMMARY:${icsEscape(block.title)}`,
    `DESCRIPTION:${icsEscape(block.focusObjective || "Scheduled focus block")}`,
  ];
  if (block.recurrence === "weekly") {
    const days = (block.daysOfWeek ?? []).map((day) => ICS_DAY[day]).join(",");
    if (days) lines.push(`RRULE:FREQ=WEEKLY;BYDAY=${days}`);
  }
  if (block.notifyMinutesBefore > 0) {
    lines.push(
      "BEGIN:VALARM",
      `TRIGGER:-PT${block.notifyMinutesBefore}M`,
      "ACTION:DISPLAY",
      `DESCRIPTION:${icsEscape(block.title)}`,
      "END:VALARM",
    );
  }
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
