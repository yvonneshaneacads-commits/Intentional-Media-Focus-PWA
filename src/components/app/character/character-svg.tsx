"use client";

import { useId } from "react";
import type { CharacterMood } from "@/lib/merit";
import { cn } from "@/lib/utils";

const ART = {
  hair: "#333a5c",
  hairShine: "#6b769e",
  skin: "#f8e3cd",
  eye: "#3b3040",
  star: "#fdf6ea",
  blush: "#f2a9a0",
  mouth: "#a9745f",
  hiddenEye: "#e2b79c",
};

/**
 * Crayon-style chibi companion: navy shaggy hair over one eye, a star pupil,
 * and hand-drawn doodles floating around it. Colours are fixed so the
 * character reads the same on light and dark themes, like a sticker.
 */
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
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const haloId = `companion-halo-${uid}`;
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
      className={cn("overflow-visible", dimmed && "opacity-70")}
    >
      <defs>
        <radialGradient id={haloId} cx="50%" cy="46%" r="55%">
          <stop offset="0%" stopColor="#f7e3c8" stopOpacity={happy ? 0.5 : 0.34} />
          <stop offset="68%" stopColor="#f7e3c8" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#f7e3c8" stopOpacity="0" />
        </radialGradient>
        <clipPath id={clipId}>
          <circle cx="158" cy="150" r="23" />
        </clipPath>
      </defs>

      <circle cx="100" cy="102" r="92" fill={`url(#${haloId})`} className="companion-pulse" />

      {/* hand-drawn doodles around the character */}
      <g
        opacity={sleepy ? 0.5 : 1}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        aria-hidden
      >
        <g className="companion-spark" style={{ animationDelay: "0.2s" }}>
          <path d="M40 44l3.6 8 8 3.6-8 3.6-3.6 8-3.6-8-8-3.6 8-3.6z" stroke="#f2c14e" strokeWidth="2.6" />
        </g>
        <g className="companion-spark" style={{ animationDelay: "1.1s" }}>
          <path d="M174 76l2 4.6 4.6 2-4.6 2-2 4.6-2-4.6-4.6-2 4.6-2z" stroke="#f2a93b" strokeWidth="2.2" />
        </g>
        <path d="M124 30c4-7 13-5 13 2 0 6-7 9-13 13-6-4-13-7-13-13 0-7 9-9 13-2z" stroke="#f7b6c8" strokeWidth="2.4" />
        <path d="M26 128c-6 0-9-6-4-9 4-2 6 1 6 4 0-6 7-8 9-3 1 4-4 8-11 8z" stroke="#bcd3f2" strokeWidth="2.2" />
        <path d="M166 100c4-7 13-5 12 2-1 5-7 8-13 12-5-6-10-9-9-14 1-6 9-6 10 0z" stroke="#f7b6c8" strokeWidth="2.2" />
        <path d="M180 124c0-6 7-9 10-4 2 3-1 6-4 6 6-1 9 6 4 9-4 2-9-3-10-11z" stroke="#e98a7a" strokeWidth="2.2" />
        <path d="M156 162c2-6 9-8 12-3 3 5-2 9-9 10-6 1-11-2-10-7 1-4 5-4 7 0z" stroke="#e8c99b" strokeWidth="2.2" />
        <path d="M114 168c4-5 10-3 10 3 0 5-5 7-10 10-5-3-10-5-10-10 0-6 6-8 10-3z" stroke="#f7b6c8" strokeWidth="2.2" />
        <path d="M40 166l-6 8 8 2-6 8" stroke="#f0a6b8" strokeWidth="2.4" />
        <path d="M18 84c8-6 10 4 4 6 8 0 8 8 2 9" stroke="#cfe3b8" strokeWidth="2.2" />
        <path d="M150 42c6-4 10 2 6 6 6 0 6 6 2 8" stroke="#bcd3f2" strokeWidth="2.2" />
        <circle cx="108" cy="22" r="2.4" fill="#bcd3f2" stroke="none" />
        <circle cx="188" cy="96" r="2" fill="#f2c14e" stroke="none" />
        <circle cx="22" cy="104" r="2" fill="#f7b6c8" stroke="none" />
      </g>

      <g className={cn("companion-float", sleepy && "companion-slow")}>
        {/* hair mass */}
        <path
          d="M50 116c-8-42 18-72 58-72 36 0 60 26 58 60-1 18-9 30-19 34 4-18-2-34-14-44-14-11-34-11-48 0-12 9-17 23-15 36 1 8 5 15 10 19-12 4-24-4-30-22-2-6-4-9 0-11z"
          fill={ART.hair}
        />
        {/* left side lock */}
        <path
          d="M62 92c-12 24-12 50-2 64 5 7 12 6 16 0-9-16-10-40-3-56 3-7 7-11 11-13-10-2-18 0-22 5z"
          fill={ART.hair}
        />
        {/* face */}
        <path d="M68 112c0-26 18-44 42-44 26 0 42 20 42 46 0 26-18 44-42 44s-42-20-42-46z" fill={ART.skin} />
        {/* fringe */}
        <path d="M74 74c-8 18-8 38 0 52 4 9 12 11 18 5-9-14-9-33-3-47z" fill={ART.hair} />
        <path d="M96 68c-3 17 1 33 10 43 3-14 1-30-4-43z" fill={ART.hair} />
        <path d="M118 66c1 12 3 22 9 30-2-12-2-22 1-30z" fill={ART.hair} />
        {/* ahoge */}
        <path
          d="M136 52c9-9 21-6 22 4 1 6-4 9-8 6-3-2-2-6 2-7"
          fill="none"
          stroke={ART.hair}
          strokeWidth="5"
          strokeLinecap="round"
        />
        {/* hair shine */}
        <path d="M78 60c11-6 25-8 38-4" stroke={ART.hairShine} strokeWidth="3" strokeLinecap="round" opacity="0.5" fill="none" />

        {/* the one visible eye, with a star pupil */}
        <g className="companion-blink">
          <ellipse cx="124" cy="116" rx="14" ry="16" fill={ART.eye} />
          <path
            d="M124 105l3.4 7.2 7.8 1.4-5.7 5.5 1.3 7.8-6.8-3.8-6.8 3.8 1.3-7.8-5.7-5.5 7.8-1.4z"
            fill={sleepy ? "#ded5c6" : ART.star}
            opacity={sleepy ? 0.7 : 1}
          />
          {!sleepy && <circle cx="129" cy="109" r="2.1" fill="#ffffff" />}
          {sleepy && (
            <path
              d="M110 108c4-4 10-6 14-6s10 2 14 6"
              stroke={ART.skin}
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
            />
          )}
        </g>

        {/* the hidden eye peeking under the fringe */}
        <path
          d="M82 118c3 2 7 2 10 0"
          stroke={ART.hiddenEye}
          strokeWidth="2.4"
          strokeLinecap="round"
          fill="none"
        />

        {/* blush */}
        <ellipse cx="80" cy="138" rx="11" ry="6" fill={ART.blush} opacity={sleepy ? 0.22 : happy ? 0.55 : 0.45} />
        <ellipse cx="150" cy="130" rx="8" ry="5" fill={ART.blush} opacity={sleepy ? 0.18 : 0.35} />

        {/* mouth */}
        {happy ? (
          <path d="M110 139c5 6 12 5 16-1" stroke={ART.mouth} strokeWidth="2.8" strokeLinecap="round" fill="none" />
        ) : sleepy ? (
          <path d="M114 142h10" stroke={ART.mouth} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M112 140c4 4 9 3 12-1" stroke={ART.mouth} strokeWidth="2.6" strokeLinecap="round" fill="none" />
        )}

        {/* a small pinned photo keeps the character visible when one is uploaded */}
        {avatarUrl && (
          <g>
            <circle cx="158" cy="150" r="26" fill="var(--app-surface)" opacity="0.9" />
            <circle cx="158" cy="150" r="23" fill="var(--app-elevated)" />
            <image
              href={avatarUrl}
              x="135"
              y="127"
              width="46"
              height="46"
              clipPath={`url(#${clipId})`}
              preserveAspectRatio="xMidYMid slice"
            />
            <circle cx="158" cy="150" r="23" fill="none" stroke={ART.blush} strokeWidth="2.4" />
          </g>
        )}
      </g>

      {happy && (
        <g className="companion-spark" style={{ animationDelay: "1.8s" }}>
          <path d="M158 66l1.8 4.2 4.2 1.8-4.2 1.8-1.8 4.2-1.8-4.2-4.2-1.8 4.2-1.8Z" fill="#f2c14e" />
        </g>
      )}
    </svg>
  );
}
