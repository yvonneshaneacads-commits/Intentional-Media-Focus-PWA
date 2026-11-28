import type { CharacterStats, IntentCategory, WatchLogEntry } from "../types/schema.ts";

export const XP_PER_MINUTE: Record<IntentCategory, number> = { growth: 2, neutral: 1, junk: 0.5 };
export const HP_PER_MINUTE: Record<IntentCategory, number> = { growth: 0.2, neutral: 0, junk: -1 };
export const ON_SCHEDULE_BONUS_XP = 50;
export const DISCIPLINE_PER_COMPLETION = 2;
export const STREAK_MULTIPLIER = 1.25;
export const STREAK_MULTIPLIER_FROM = 3;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export function xpForLevel(level: number): number {
  return 120 + (Math.max(1, level) - 1) * 60;
}

export function streakMultiplier(streak: number): number {
  return streak >= STREAK_MULTIPLIER_FROM ? STREAK_MULTIPLIER : 1;
}

export function grantXP(character: CharacterStats, amount: number): CharacterStats {
  let currentXP = character.currentXP + amount;
  let level = character.level;
  let threshold = character.xpToNextLevel > 0 ? character.xpToNextLevel : xpForLevel(level);
  while (currentXP >= threshold) {
    currentXP -= threshold;
    level += 1;
    threshold = xpForLevel(level);
  }
  return {
    ...character,
    level,
    currentXP: Math.round(currentXP * 100) / 100,
    xpToNextLevel: threshold,
  };
}

/** One committed minute of active playback. */
export function applyWatchMinute(character: CharacterStats, intent: IntentCategory, onSchedule: boolean): CharacterStats {
  const multiplier = streakMultiplier(character.onScheduleStreak);
  const gained = XP_PER_MINUTE[intent] * multiplier;
  const hp = clamp(character.hp + HP_PER_MINUTE[intent], 0, 100);
  return { ...grantXP(character, gained), hp: Math.round(hp * 100) / 100 };
}

/** A finished scheduled session: bonus XP, discipline and streak. */
export function applyScheduledCompletion(character: CharacterStats, streak: number): CharacterStats {
  const next = grantXP(character, ON_SCHEDULE_BONUS_XP);
  return {
    ...next,
    onScheduleStreak: streak,
    longestStreak: Math.max(next.longestStreak, streak),
    attributes: {
      ...next.attributes,
      discipline: clamp(next.attributes.discipline + DISCIPLINE_PER_COMPLETION, 0, 100),
    },
    hp: Math.round(clamp(next.hp + 6, 0, 100) * 100) / 100,
  };
}

/** Consecutive-day streak update from the latest completed calendar day. */
export function nextStreak(current: number, lastCompletedKey: string | null, todayKey: string): number {
  if (!lastCompletedKey) return 1;
  if (lastCompletedKey === todayKey) return Math.max(1, current);
  const last = new Date(lastCompletedKey);
  const today = new Date(todayKey);
  const days = Math.round((today.getTime() - last.getTime()) / 86_400_000);
  return days === 1 ? current + 1 : 1;
}

export function weeklyTotals(logs: WatchLogEntry[], now = new Date()): Record<IntentCategory, number> {
  const cutoff = now.getTime() - 7 * 86_400_000;
  const totals: Record<IntentCategory, number> = { growth: 0, neutral: 0, junk: 0 };
  for (const log of logs) {
    const time = new Date(log.timestamp).getTime();
    if (Number.isNaN(time) || time < cutoff) continue;
    totals[log.intent] += log.minutesWatched;
  }
  return totals;
}

export function todayTotals(logs: WatchLogEntry[], now = new Date()): Record<IntentCategory, number> {
  const totals: Record<IntentCategory, number> = { growth: 0, neutral: 0, junk: 0 };
  for (const log of logs) {
    const date = new Date(log.timestamp);
    if (date.toDateString() !== now.toDateString()) continue;
    totals[log.intent] += log.minutesWatched;
  }
  return totals;
}

export function ratioTotals(totals: Record<IntentCategory, number>) {
  const total = totals.growth + totals.neutral + totals.junk;
  return {
    total,
    growthPct: total ? (totals.growth / total) * 100 : 0,
    neutralPct: total ? (totals.neutral / total) * 100 : 0,
    junkPct: total ? (totals.junk / total) * 100 : 0,
  };
}

export function onScheduleRate(logs: WatchLogEntry[], now = new Date()): number {
  const cutoff = now.getTime() - 7 * 86_400_000;
  let total = 0;
  let onSchedule = 0;
  for (const log of logs) {
    const time = new Date(log.timestamp).getTime();
    if (Number.isNaN(time) || time < cutoff) continue;
    total += log.minutesWatched;
    if (log.wasOnSchedule) onSchedule += log.minutesWatched;
  }
  return total ? (onSchedule / total) * 100 : 0;
}

export type CharacterMood = "ascendant" | "steady" | "foggy";

export function characterMood(
  totals: Record<IntentCategory, number>,
  scheduleRate: number,
  missedRecently: boolean,
): CharacterMood {
  const { growthPct, junkPct, total } = ratioTotals(totals);
  if (total === 0) return missedRecently ? "foggy" : "steady";
  if (junkPct > 30 || missedRecently) return "foggy";
  if (growthPct >= 70 && scheduleRate >= 70) return "ascendant";
  if (growthPct >= 45) return "steady";
  return "foggy";
}

export function recomputeAttributes(character: CharacterStats, now = new Date()): CharacterStats {
  const totals = weeklyTotals(character.watchLogs, now);
  const { total, growthPct, junkPct } = ratioTotals(totals);
  if (total === 0) return character;
  return {
    ...character,
    attributes: {
      ...character.attributes,
      focus: Math.round(clamp(35 + growthPct * 0.65 - junkPct * 0.15, 0, 100)),
      clarity: Math.round(clamp(40 + growthPct * 0.5 - junkPct * 0.45, 0, 100)),
    },
  };
}

export function expectedImpact(intent: IntentCategory, minutes = 10): { xp: number; hp: number } {
  return { xp: Math.round(XP_PER_MINUTE[intent] * minutes), hp: Math.round(HP_PER_MINUTE[intent] * minutes) };
}
