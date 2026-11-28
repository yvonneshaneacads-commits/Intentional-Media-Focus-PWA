"use client";

import type { CharacterMood } from "@/lib/merit";

const MOOD_STYLES: Record<CharacterMood, { aura: string; eye: string; mouth: string; accent: string }> = {
  ascendant: { aura: "var(--app-accent)", eye: "var(--app-text)", mouth: "var(--app-accent)", accent: "var(--app-accent-2)" },
  steady: { aura: "var(--app-accent-2)", eye: "var(--app-text)", mouth: "var(--app-muted)", accent: "var(--app-muted)" },
  foggy: { aura: "#6b7280", eye: "var(--app-muted)", mouth: "var(--app-muted)", accent: "#7c6f64" },
};

/** A small orb-spirit companion: aura, posture and face change with your week. */
export function CharacterSvg({
  mood,
  avatarUrl,
  size = 168,
  dimmed = false,
}: {
  mood: CharacterMood;
  avatarUrl?: string | null;
  size?: number;
  dimmed?: boolean;
}) {
  const style = MOOD_STYLES[mood];
  const sleepy = mood === "foggy";
  const bright = mood === "ascendant";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Companion looking ${mood}`}
      className={dimmed ? "opacity-70" : undefined}
    >
      <defs>
        <radialGradient id="companion-aura" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor={style.aura} stopOpacity={bright ? 0.45 : 0.22} />
          <stop offset="70%" stopColor={style.aura} stopOpacity="0.06" />
          <stop offset="100%" stopColor={style.aura} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="companion-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--app-elevated)" />
          <stop offset="100%" stopColor="var(--app-surface)" />
        </linearGradient>
      </defs>

      <circle cx="100" cy="100" r="96" fill="url(#companion-aura)" />
      {bright && (
        <>
          <circle cx="42" cy="58" r="3" fill={style.accent} opacity="0.8" />
          <circle cx="158" cy="70" r="2.4" fill={style.accent} opacity="0.65" />
          <circle cx="150" cy="140" r="2.8" fill={style.aura} opacity="0.7" />
        </>
      )}

      <ellipse cx="100" cy="176" rx="42" ry="7" fill="#000" opacity="0.28" />

      <path
        d={
          sleepy
            ? "M100 42c30 0 50 26 50 58 0 30-20 52-50 52s-50-22-50-52c0-32 20-58 50-58Z"
            : "M100 36c32 0 52 28 52 62 0 32-22 56-52 56s-52-24-52-56c0-34 20-62 52-62Z"
        }
        fill="url(#companion-body)"
        stroke={style.aura}
        strokeOpacity={bright ? 0.55 : 0.3}
        strokeWidth="2"
      />

      {avatarUrl ? (
        <clipPath id="companion-avatar">
          <circle cx="100" cy="92" r="30" />
        </clipPath>
      ) : null}
      {avatarUrl ? (
        <image
          href={avatarUrl}
          x="70"
          y="62"
          width="60"
          height="60"
          clipPath="url(#companion-avatar)"
          preserveAspectRatio="xMidYMid slice"
        />
      ) : (
        <>
          {sleepy ? (
            <>
              <path d="M74 88q10 7 20 0" stroke={style.eye} strokeWidth="3.4" fill="none" strokeLinecap="round" />
              <path d="M106 88q10 7 20 0" stroke={style.eye} strokeWidth="3.4" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="82" cy="86" r={bright ? 5.4 : 4.6} fill={style.eye} />
              <circle cx="118" cy="86" r={bright ? 5.4 : 4.6} fill={style.eye} />
              {bright && (
                <>
                  <circle cx="84" cy="84" r="1.6" fill="var(--app-bg)" />
                  <circle cx="120" cy="84" r="1.6" fill="var(--app-bg)" />
                </>
              )}
            </>
          )}
          {mood === "steady" && <path d="M88 112q12 7 24 0" stroke={style.mouth} strokeWidth="3" fill="none" strokeLinecap="round" />}
          {bright && <path d="M86 108q14 16 28 0" stroke={style.mouth} strokeWidth="3.4" fill="none" strokeLinecap="round" />}
          {sleepy && <path d="M88 116q6-6 12 0t12 0" stroke={style.mouth} strokeWidth="3" fill="none" strokeLinecap="round" />}
        </>
      )}

      {bright && (
        <path d="M100 18l4 9 9 4-9 4-4 9-4-9-9-4 9-4Z" fill={style.accent} opacity="0.9" />
      )}
      {sleepy && (
        <g opacity="0.6">
          <circle cx="140" cy="52" r="3" fill="var(--app-muted)" />
          <circle cx="152" cy="44" r="2" fill="var(--app-muted)" />
        </g>
      )}
    </svg>
  );
}
