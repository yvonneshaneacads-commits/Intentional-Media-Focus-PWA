"use client";

import Link from "next/link";
import { Flame, Heart, Sparkles } from "lucide-react";
import { CharacterSvg } from "@/components/app/character/character-svg";
import { MOOD_COPY, useCharacterSummary } from "@/components/app/character/use-character";
import { useAppState } from "@/hooks/use-app-state";
import { cn } from "@/lib/utils";

export function CharacterCard({ compact = false }: { compact?: boolean }) {
  const state = useAppState();
  const summary = useCharacterSummary();
  const copy = MOOD_COPY[summary.mood];
  const character = summary.character;

  if (compact) {
    return (
      <Link href="/profile" className="flex items-center gap-3 rounded-2xl border border-app-border bg-app-surface p-3">
        <CharacterSvg mood={summary.mood} avatarUrl={state.theme.customIconDataUrl} companionImage={summary.companionImage} size={48} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{character.name}</p>
          <p className="text-[11px] text-app-muted">Lv {character.level} · {copy.label}</p>
        </div>
      </Link>
    );
  }

  return (
    <section className="surface-card relative overflow-hidden rounded-3xl p-4 md:p-5">
      <div className="absolute -right-10 -top-16 h-44 w-44 rounded-full bg-[var(--app-glow)] blur-3xl" aria-hidden />
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="mx-auto shrink-0 sm:mx-0">
          <CharacterSvg mood={summary.mood} avatarUrl={state.theme.customIconDataUrl} companionImage={summary.companionImage} size={132} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold">{character.name}</h2>
            <span className="rounded-full border border-app-border px-2 py-0.5 font-mono text-[11px] text-app-muted">
              Lv {character.level}
            </span>
            <span className={cn("flex items-center gap-1 text-[11px] font-medium", copy.tone)}>
              <Sparkles className="h-3 w-3" /> {copy.label}
            </span>
          </div>
          <p className="mt-1 text-sm leading-relaxed text-app-muted">{copy.line}</p>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <Meter label="XP" value={`${Math.round(character.currentXP)}/${character.xpToNextLevel}`} percent={summary.xpPercent} tone="var(--app-accent)" />
            <Meter
              label="HP"
              value={`${Math.round(character.hp)}`}
              percent={Math.round(character.hp)}
              tone="var(--app-accent-2)"
              icon={<Heart className="h-3 w-3" />}
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-app-muted">
            <span className="flex items-center gap-1">
              <Flame className="h-3.5 w-3.5 text-app-accent2" />
              <strong className="font-mono text-app-text">{character.onScheduleStreak}d</strong> streak
            </span>
            <span>best {character.longestStreak}d</span>
            <span className="h-3 w-px bg-app-border" aria-hidden />
            {(["focus", "discipline", "clarity"] as const).map((attribute) => (
              <span key={attribute} className="flex items-center gap-1.5 capitalize">
                {attribute}
                <span className="h-1.5 w-10 overflow-hidden rounded-full bg-app-elevated">
                  <span
                    className="block h-full rounded-full bg-app-accent"
                    style={{ width: `${character.attributes[attribute]}%` }}
                  />
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Meter({
  label,
  value,
  percent,
  tone,
  icon,
}: {
  label: string;
  value: string;
  percent: number;
  tone: string;
  icon?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] text-app-muted">
        <span className="flex items-center gap-1 uppercase tracking-wider">
          {icon}
          {label}
        </span>
        <span className="font-mono">{value}</span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-app-elevated">
        <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(2, percent)}%`, background: tone }} />
      </div>
    </div>
  );
}

/** Small companion chip for headers and the player (mood + streak). */
export function CompanionChip({ className }: { className?: string }) {
  const state = useAppState();
  const summary = useCharacterSummary();
  return (
    <Link
      href="/profile"
      className={cn("flex items-center gap-2 rounded-full border border-app-border bg-app-surface px-2 py-1 pr-3", className)}
      aria-label={`${summary.character.name}, ${MOOD_COPY[summary.mood].label}`}
    >
      <CharacterSvg mood={summary.mood} avatarUrl={state.theme.customIconDataUrl} companionImage={summary.companionImage} size={26} />
      <span className="text-[11px] text-app-muted">
        {summary.character.name} · <span className={MOOD_COPY[summary.mood].tone}>{MOOD_COPY[summary.mood].label}</span>
      </span>
    </Link>
  );
}
