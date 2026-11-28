import test from "node:test";
import assert from "node:assert/strict";
import {
  applyScheduledCompletion,
  applyWatchMinute,
  characterMood,
  grantXP,
  nextStreak,
  onScheduleRate,
  ratioTotals,
  streakMultiplier,
  weeklyTotals,
  xpForLevel,
} from "./merit.ts";
import type { CharacterStats, WatchLogEntry } from "../types/schema.ts";

function character(overrides: Partial<CharacterStats> = {}): CharacterStats {
  return {
    name: "Arc",
    level: 1,
    currentXP: 0,
    xpToNextLevel: 120,
    hp: 100,
    attributes: { focus: 40, discipline: 20, clarity: 50 },
    onScheduleStreak: 0,
    longestStreak: 0,
    watchLogs: [],
    ...overrides,
  };
}

function log(minutes: number, intent: "growth" | "neutral" | "junk", onSchedule = false, offsetDays = 0): WatchLogEntry {
  const date = new Date();
  date.setDate(date.getDate() - offsetDays);
  return {
    id: `${intent}-${minutes}-${offsetDays}`,
    mediaId: "m",
    intent,
    minutesWatched: minutes,
    wasOnSchedule: onSchedule,
    timestamp: date.toISOString(),
  };
}

test("level thresholds grow linearly", () => {
  assert.equal(xpForLevel(1), 120);
  assert.equal(xpForLevel(3), 240);
});

test("XP levels up and carries the remainder", () => {
  const next = grantXP(character({ currentXP: 100 }), 50);
  assert.equal(next.level, 2);
  assert.equal(next.currentXP, 30);
  assert.equal(next.xpToNextLevel, xpForLevel(2));
});

test("streak multiplier unlocks at three days", () => {
  assert.equal(streakMultiplier(2), 1);
  assert.equal(streakMultiplier(3), 1.25);
});

test("growth minutes add XP and never cost HP", () => {
  const next = applyWatchMinute(character({ hp: 100 }), "growth", false);
  assert.equal(next.currentXP, 2);
  assert.ok(next.hp >= 100);
});

test("junk minutes cost HP and stop at zero", () => {
  let stats = character({ hp: 2 });
  for (let index = 0; index < 5; index += 1) stats = applyWatchMinute(stats, "junk", false);
  assert.equal(stats.hp, 0);
  assert.ok(stats.currentXP > 0);
});

test("scheduled completion awards bonus XP, discipline and streak", () => {
  const next = applyScheduledCompletion(character(), 3);
  assert.equal(next.currentXP, 50);
  assert.equal(next.attributes.discipline, 22);
  assert.equal(next.onScheduleStreak, 3);
  assert.equal(next.longestStreak, 3);
});

test("streak resets after a gap and grows on consecutive days", () => {
  assert.equal(nextStreak(4, "2026-12-07", "2026-12-08"), 5);
  assert.equal(nextStreak(4, "2026-12-05", "2026-12-08"), 1);
  assert.equal(nextStreak(4, "2026-12-08", "2026-12-08"), 4);
});

test("weekly totals ignore logs older than seven days", () => {
  const logs = [log(30, "growth"), log(10, "junk", false, 9), log(5, "neutral", true, 1)];
  const totals = weeklyTotals(logs);
  assert.equal(totals.growth, 30);
  assert.equal(totals.neutral, 5);
  assert.equal(totals.junk, 0);
  const ratio = ratioTotals(totals);
  assert.ok(ratio.growthPct > 80);
  assert.ok(onScheduleRate(logs) > 0);
});

test("mood follows growth share, junk share and missed blocks", () => {
  assert.equal(characterMood({ growth: 80, neutral: 10, junk: 0 }, 80, false), "ascendant");
  assert.equal(characterMood({ growth: 50, neutral: 40, junk: 10 }, 40, false), "steady");
  assert.equal(characterMood({ growth: 90, neutral: 5, junk: 45 }, 80, false), "foggy");
  assert.equal(characterMood({ growth: 90, neutral: 10, junk: 0 }, 90, true), "foggy");
});
