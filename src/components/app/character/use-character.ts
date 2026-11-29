"use client";

import { useAppState } from "@/hooks/use-app-state";
import { useNow } from "@/hooks/use-clock";
import { characterMood, onScheduleRate, ratioTotals, weeklyTotals } from "@/lib/merit";
import { missedRecently } from "@/lib/schedule";

export function useCharacterSummary() {
  const state = useAppState();
  const now = useNow(60_000);
  const reference = now ?? new Date(0);
  const totals = weeklyTotals(state.character.watchLogs, reference);
  const ratio = ratioTotals(totals);
  const scheduleRate = onScheduleRate(state.character.watchLogs, reference);
  const missed = missedRecently(state.blocks, reference);
  const mood = characterMood(totals, scheduleRate, missed);
  const xpPercent = Math.min(
    100,
    Math.round((state.character.currentXP / Math.max(1, state.character.xpToNextLevel)) * 100),
  );
  const companionImage = state.theme.companionMode === "image" ? state.theme.customCompanionDataUrl : null;
  return {
    character: state.character,
    companionImage,
    totals,
    ratio,
    scheduleRate,
    missed,
    mood,
    xpPercent,
    ready: Boolean(now),
  };
}

export const MOOD_COPY = {
  ascendant: {
    label: "Energized",
    line: "You are stacking deliberate days. Keep the early slot sacred — the streak is doing the work now.",
    tone: "text-app-accent",
  },
  steady: {
    label: "Steady",
    line: "Steady beats intense. One growth block today keeps the arc intact.",
    tone: "text-app-accent2",
  },
  foggy: {
    label: "Foggy",
    line: "Fog is information, not a verdict. Swap the next twenty minutes for a growth item and watch it lift.",
    tone: "text-app-muted",
  },
} as const;
