"use client";

import { useId } from "react";
import type { CharacterMood } from "@/lib/merit";
import { cn } from "@/lib/utils";

const MOOD_STYLES: Record<CharacterMood, { aura: string; eye: string; mouth: string; accent: string; blush: string }> = {
  ascendant: {
    aura: "var(--app-accent)",
    eye: "var(--app-text)",
    mouth: "var(--app-accent)",
    accent: "var(--app-accent-2)",
    blush: "var(--app-accent-2)",
  },
  steady: {
    aura: "var(--app-accent-2)",
    eye: "var(--app-text)",
    mouth: "var(--app-muted)",
    accent: "var(--app-muted)",
    blush: "var(--app-accent-2)",
  },
  foggy: {
    aura: "#7c8794",
    eye: "var(--app-muted)",
    mouth: "var(--app-muted)",
    accent: "#8a9199",
    blush: "var(--app-muted)",
  },
};

const MOOD_GLOW: Record<CharacterMood, string> = {
  ascendant: "var(--app-accent)",
  steady: "var(--app-accent-2)",
  foggy: "#9aa3ad",
};

const MOOD_SPARKS: Record<CharacterMood, Array<{ x: number; y: number; s: number; color: string }>> = {
  ascendant: [
    { x: 162, y: 52, s: 1, color: "#f2c14e" },
    { x: 30, y: 74, s: 0.8, color: "var(--app-accent)" },
    { x: 154, y: 154, s: 0.65, color: "var(--app-accent-2)" },
  ],
  steady: [{ x: 160, y: 62, s: 0.85, color: "#f2c14e" }],
  foggy: [],
};

function Spark({ x, y, s, color, delay }: { x: number; y: number; s: number; color: string; delay: number }) {
  // The CSS scale animation owns the transform property, so positioning lives
  // in wrapper groups instead of a transform attribute on the animated node.
  return (
    <g transform={`translate(${x} ${y})`}>
      <g transform={`scale(${s})`}>
        <g className="companion-spark" style={{ animationDelay: `${delay}s` }}>
          <path d="M0-14 3.6-4 14 0 3.6 4 0 14-3.6 4-14 0-3.6-4Z" fill={color} />
        </g>
      </g>
    </g>
  );
}

/**
 * The companion. By default it is the drawn round creature that floats,
 * blinks and glows with your mood; if you upload an image, that image becomes
 * the companion and keeps a float, breathing scale, glow and sparkles.
 */
export function CharacterSvg({
  mood,
  avatarUrl,
  companionImage,
  size = 168,
  dimmed = false,
}: {
  mood: CharacterMood;
  avatarUrl?: string | null;
  /** When set (and companion mode is "image"), this image becomes the companion. */
  companionImage?: string | null;
  size?: number;
  dimmed?: boolean;
}) {
  const style = MOOD_STYLES[mood];
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const auraId = `companion-aura-${uid}`;
  const bodyId = `companion-body-${uid}`;
  const clipId = `companion-avatar-${uid}`;
  const glowId = `companion-glow-${uid}`;
  const happy = mood === "ascendant";
  const sleepy = mood === "foggy";
  const uploaded = companionImage?.trim() ? companionImage : null;

  if (uploaded) {
    const sparks = MOOD_SPARKS[mood];
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        role="img"
        aria-label={`Companion looking ${mood}`}
        className={cn("overflow-visible", dimmed && "opacity-70")}
      >
        <defs>
          <radialGradient id={glowId} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor={MOOD_GLOW[mood]} stopOpacity={happy ? 0.5 : sleepy ? 0.22 : 0.32} />
            <stop offset="68%" stopColor={MOOD_GLOW[mood]} stopOpacity="0.1" />
            <stop offset="100%" stopColor={MOOD_GLOW[mood]} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="100" cy="100" r="90" fill={`url(#${glowId})`} className="companion-pulse" />
        <ellipse cx="100" cy="185" rx="34" ry="5" fill="#000" opacity="0.2" className="companion-shadow" />

        <g className={cn("companion-float", sleepy && "companion-slow")}>
          <g className="companion-breathe">
            <image
              href={uploaded}
              x="22"
              y="16"
              width="156"
              height="156"
              preserveAspectRatio="xMidYMid meet"
              className="companion-sticker"
            />
          </g>
        </g>

        {sparks.map((spark, index) => (
          <Spark key={index} x={spark.x} y={spark.y} s={spark.s} color={spark.color} delay={index * 0.9} />
        ))}
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      role="img"
      aria-label={`Companion looking ${mood}`}
      className={cn(dimmed && "opacity-70", "overflow-visible")}
    >
      <defs>
        <radialGradient id={auraId} cx="50%" cy="46%" r="55%">
          <stop offset="0%" stopColor={style.aura} stopOpacity={happy ? 0.5 : 0.3} />
          <stop offset="65%" stopColor={style.aura} stopOpacity="0.1" />
          <stop offset="100%" stopColor={style.aura} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={bodyId} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="var(--app-elevated)" />
          <stop offset="100%" stopColor="var(--app-surface)" />
        </linearGradient>
        <clipPath id={clipId}>
          <circle cx="100" cy="114" r="36" />
        </clipPath>
      </defs>

      <circle cx="100" cy="104" r="94" fill={`url(#${auraId})`} className="companion-pulse" />
      <ellipse cx="100" cy="183" rx="34" ry="5.5" fill="#000" opacity="0.22" className="companion-shadow" />

      <g className={cn("companion-float", sleepy && "companion-slow")}>
        {/* little feet */}
        <ellipse cx="82" cy="172" rx="12" ry="7" fill="var(--app-elevated)" stroke={style.aura} strokeOpacity="0.25" strokeWidth="2" />
        <ellipse cx="118" cy="172" rx="12" ry="7" fill="var(--app-elevated)" stroke={style.aura} strokeOpacity="0.25" strokeWidth="2" />

        {/* ears */}
        <path
          d="M66 88C52 70 52 52 60 46c10-7 22 6 28 24Z"
          fill={`url(#${bodyId})`}
          stroke={style.aura}
          strokeOpacity="0.38"
          strokeWidth="2"
        />
        <path
          d="M134 88c14-18 14-36 6-42-10-7-22 6-28 24Z"
          fill={`url(#${bodyId})`}
          stroke={style.aura}
          strokeOpacity="0.38"
          strokeWidth="2"
        />
        <path d="M69 76c-7-13-7-20-3-22 6-2 12 8 15 18Z" fill={style.aura} opacity="0.22" />
        <path d="M131 76c7-13 7-20 3-22-6-2-12 8-15 18Z" fill={style.aura} opacity="0.22" />

        {/* arms */}
        <ellipse cx="46" cy="136" rx="9" ry="12" fill={`url(#${bodyId})`} stroke={style.aura} strokeOpacity="0.32" strokeWidth="2" />
        <ellipse cx="154" cy="136" rx="9" ry="12" fill={`url(#${bodyId})`} stroke={style.aura} strokeOpacity="0.32" strokeWidth="2" />

        {/* body */}
        <path
          d="M100 62c37 0 57 26 57 57 0 34-26 54-57 54s-57-20-57-54c0-31 20-57 57-57Z"
          fill={`url(#${bodyId})`}
          stroke={style.aura}
          strokeOpacity="0.36"
          strokeWidth="2.5"
        />

        {/* hair tuft */}
        <path
          d="M100 62c1-13 9-19 18-18"
          stroke={style.aura}
          strokeOpacity="0.6"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />

        {avatarUrl ? (
          <>
            <circle cx="100" cy="114" r="40" fill="var(--app-surface)" stroke={style.aura} strokeOpacity="0.5" strokeWidth="3" />
            <image href={avatarUrl} x="64" y="78" width="72" height="72" clipPath={`url(#${clipId})`} preserveAspectRatio="xMidYMid slice" />
            <ellipse cx="68" cy="140" rx="7" ry="4.5" fill={style.blush} opacity="0.32" />
            <ellipse cx="132" cy="140" rx="7" ry="4.5" fill={style.blush} opacity="0.32" />
          </>
        ) : (
          <>
            {/* blush */}
            <ellipse cx="68" cy="129" rx="9" ry="5.5" fill={style.blush} opacity={sleepy ? 0.16 : 0.3} />
            <ellipse cx="132" cy="129" rx="9" ry="5.5" fill={style.blush} opacity={sleepy ? 0.16 : 0.3} />

            <g className="companion-blink">
              {sleepy ? (
                <>
                  <path d="M70 112q9 8 18 0" stroke={style.eye} strokeWidth="3.4" fill="none" strokeLinecap="round" />
                  <path d="M112 112q9 8 18 0" stroke={style.eye} strokeWidth="3.4" fill="none" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <ellipse cx="79" cy="110" rx={happy ? 9 : 8.2} ry={happy ? 11 : 10.4} fill={style.eye} />
                  <ellipse cx="121" cy="110" rx={happy ? 9 : 8.2} ry={happy ? 11 : 10.4} fill={style.eye} />
                  <circle cx="82" cy="106" r={happy ? 3.2 : 2.8} fill="var(--app-bg)" opacity="0.9" />
                  <circle cx="124" cy="106" r={happy ? 3.2 : 2.8} fill="var(--app-bg)" opacity="0.9" />
                  <circle cx="76" cy="115" r="1.5" fill="var(--app-bg)" opacity="0.55" />
                  <circle cx="118" cy="115" r="1.5" fill="var(--app-bg)" opacity="0.55" />
                </>
              )}
            </g>

            {happy && (
              <>
                <path d="M91 131q9 14 18 0" stroke={style.mouth} strokeWidth="3.6" fill="none" strokeLinecap="round" />
                <ellipse cx="100" cy="137.5" rx="3.4" ry="2.2" fill={style.mouth} opacity="0.5" />
              </>
            )}
            {mood === "steady" && (
              <path d="M93 133q7 7 14 0" stroke={style.mouth} strokeWidth="3.2" fill="none" strokeLinecap="round" />
            )}
            {sleepy && (
              <path d="M92 137q4-4 8 0t8 0" stroke={style.mouth} strokeWidth="3" fill="none" strokeLinecap="round" />
            )}
          </>
        )}
      </g>

      {happy && (
        <>
          <g className="companion-spark" style={{ animationDelay: "0s" }}>
            <path d="M164 56l2.6 6 6 2.6-6 2.6-2.6 6-2.6-6-6-2.6 6-2.6Z" fill={style.accent} />
          </g>
          <g className="companion-spark" style={{ animationDelay: "0.9s" }}>
            <path d="M40 76l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8Z" fill={style.aura} opacity="0.8" />
          </g>
          <g className="companion-spark" style={{ animationDelay: "1.6s" }}>
            <path d="M156 150l1.4 3.2 3.2 1.4-3.2 1.4-1.4 3.2-1.4-3.2-3.2-1.4 3.2-1.4Z" fill={style.aura} opacity="0.6" />
          </g>
        </>
      )}

      {sleepy && (
        <g opacity="0.55" className="companion-spark" style={{ animationDuration: "7s" }}>
          <circle cx="152" cy="66" r="4" fill="var(--app-muted)" />
          <circle cx="164" cy="54" r="2.6" fill="var(--app-muted)" />
          <circle cx="170" cy="44" r="1.8" fill="var(--app-muted)" />
        </g>
      )}
    </svg>
  );
}
