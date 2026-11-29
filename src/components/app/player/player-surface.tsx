"use client";

import { useMemo } from "react";
import {
  AudioLines,
  ChevronDown,
  Gauge,
  Maximize2,
  Moon,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Timer,
  X,
} from "lucide-react";
import { usePlayer } from "@/components/app/player/player-provider";
import { useAppState } from "@/hooks/use-app-state";
import { CompanionChip } from "@/components/app/character/character-card";
import { setPlayerPrefs } from "@/lib/store/actions";
import { INTENT_LABELS } from "@/types/schema";
import { XP_PER_MINUTE } from "@/lib/merit";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];
const SLEEP_OPTIONS = [15, 30, 45, 60];

export function PlayerSurface() {
  const player = usePlayer();
  const state = useAppState();
  const { current } = player;
  const prefs = state.player;

  const estimate = useMemo(() => {
    if (!current) return 0;
    return Math.round(player.sessionMinutes * XP_PER_MINUTE[current.intent] * (state.character.onScheduleStreak >= 3 ? 1.25 : 1));
  }, [current, player.sessionMinutes, state.character.onScheduleStreak]);

  if (!current) return null;

  const expanded = player.expanded;
  const duration = player.duration > 0 ? player.duration : current.durationSeconds;

  return (
    <>
      {/* The iframe stays mounted for the life of the session so collapsed and
          expanded states share one audio pipeline. */}
      <div
        className={cn(
          "z-[60] overflow-hidden bg-black",
          expanded
            ? "fixed inset-x-3 top-[4.25rem] mx-auto aspect-video max-w-3xl rounded-2xl border border-app-border shadow-2xl md:top-[4.5rem]"
            : "pointer-events-none fixed bottom-0 left-0 h-px w-px opacity-0",
          player.screenOff && "pointer-events-none opacity-0",
        )}
        aria-hidden={player.screenOff || !expanded}
      >
        <div ref={player.attachHost} className="h-full w-full" />
      </div>

      {!expanded && (
        <div className="fixed inset-x-3 bottom-[calc(4.9rem+env(safe-area-inset-bottom))] z-40 md:inset-x-auto md:bottom-6 md:right-6 md:w-[23rem]">
          <div className="surface-card flex items-center gap-3 rounded-2xl p-2 pr-1 shadow-[0_18px_50px_rgba(0,0,0,0.45)]">
            <button
              type="button"
              onClick={() => player.setExpanded(true)}
              className="relative h-12 w-16 shrink-0 overflow-hidden rounded-xl"
              aria-label="Open player"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={current.thumbnailUrl} alt="" className="h-full w-full object-cover" />
              <span className="absolute inset-0 grid place-items-center bg-black/35 text-white">
                <Play className="h-5 w-5" fill="currentColor" />
              </span>
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{current.title}</p>
              <p className="truncate text-[11px] text-app-muted">
                {player.activeBlock ? `Scheduled · ${player.activeBlock.block.title}` : player.queueLabel || current.channelTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={player.toggle}
              aria-label={player.isPlaying ? "Pause" : "Play"}
              className="grid h-10 w-10 place-items-center rounded-full bg-app-accent text-app-accentInk"
            >
              {player.isPlaying ? <Pause className="h-4 w-4" fill="currentColor" /> : <Play className="ml-0.5 h-4 w-4" fill="currentColor" />}
            </button>
            <button
              type="button"
              onClick={() => player.setExpanded(true)}
              aria-label="Expand player"
              className="grid h-10 w-9 place-items-center rounded-full text-app-muted hover:text-app-text"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {expanded && (
        <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-app-bg pb-16 app-scroll">
          <div className="mx-auto flex min-h-full max-w-3xl flex-col px-4 pb-10 pt-3 md:px-6">
            <header className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => player.setExpanded(false)}
                className="flex items-center gap-1.5 rounded-full px-2 py-1 text-sm text-app-muted hover:text-app-text"
              >
                <ChevronDown className="h-4 w-4" /> Minimise
              </button>
              <p className="eyebrow truncate">{player.activeBlock ? "Scheduled session" : "Now playing"}</p>
              <div className="flex items-center gap-1">
                <CompanionChip className="mr-1 hidden md:flex" />
                <button
                  type="button"
                  onClick={() => player.stop()}
                  aria-label="Close player"
                  className="grid h-9 w-9 place-items-center rounded-full text-app-muted hover:text-app-text"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </header>

            <div className="relative mt-3 aspect-video w-full">
              {player.screenOff && (
                <div className="absolute inset-0 grid place-items-center overflow-hidden rounded-2xl border border-app-border bg-app-elevated text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={current.thumbnailUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
                  <div className="relative px-6">
                    <AudioLines className={cn("mx-auto h-8 w-8 text-app-accent", player.isPlaying && "animate-pulse")} />
                    <p className="mt-3 text-sm font-medium">Screen-off audio mode</p>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-app-muted">
                      {player.audioStatus.message ?? "Switching to a public audio stream…"}
                    </p>
                    <button
                      type="button"
                      onClick={() => player.setScreenOff(false)}
                      className="mt-4 rounded-full border border-app-border px-4 py-1.5 text-xs text-app-text"
                    >
                      Back to video
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-app-accentSoft px-2.5 py-1 text-[11px] font-medium text-app-accent">
                  {INTENT_LABELS[current.intent]}
                </span>
                <span className="rounded-full border border-app-border px-2.5 py-1 text-[11px] text-app-muted">{current.formatTag}</span>
                {player.activeBlock && (
                  <span className="rounded-full border border-app-accentLine bg-app-accentSoft px-2.5 py-1 text-[11px] text-app-accent">
                    +50 XP if you finish
                  </span>
                )}
              </div>
              <h2 className="mt-2 text-balance text-lg font-semibold leading-snug md:text-xl">{current.title}</h2>
              <p className="text-sm text-app-muted">{current.channelTitle}</p>

              {player.playerError && (
                <p className="mt-3 rounded-xl border border-app-border bg-app-elevated p-3 text-xs text-app-muted">{player.playerError}</p>
              )}

              <div className="mt-4">
                <input
                  type="range"
                  min={0}
                  max={Math.max(duration, 1)}
                  value={Math.min(player.progress, duration || 0)}
                  onChange={(event) => player.seekTo(Number(event.target.value))}
                  aria-label="Seek"
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-app-elevated accent-[var(--app-accent)]"
                />
                <div className="mt-1 flex justify-between text-[11px] text-app-muted">
                  <span>{formatClock(player.progress)}</span>
                  <span>{duration ? formatClock(duration) : "—"}</span>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={player.previous}
                  aria-label="Previous"
                  className="grid h-12 w-12 place-items-center rounded-full border border-app-border text-app-text"
                >
                  <SkipBack className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={player.toggle}
                  aria-label={player.isPlaying ? "Pause" : "Play"}
                  className="grid h-16 w-16 place-items-center rounded-full bg-app-accent text-app-accentInk shadow-lg"
                >
                  {player.isPlaying ? <Pause className="h-6 w-6" fill="currentColor" /> : <Play className="ml-1 h-6 w-6" fill="currentColor" />}
                </button>
                <button
                  type="button"
                  onClick={player.next}
                  aria-label="Next"
                  className="grid h-12 w-12 place-items-center rounded-full border border-app-border text-app-text"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Toggle
                  active={prefs.loopSingle}
                  onClick={() => setPlayerPrefs({ loopSingle: !prefs.loopSingle, loopQueue: false })}
                  icon={<Repeat1 className="h-4 w-4" />}
                  label="Loop video"
                />
                <Toggle
                  active={prefs.loopQueue}
                  onClick={() => setPlayerPrefs({ loopQueue: !prefs.loopQueue, loopSingle: false })}
                  icon={<Repeat className="h-4 w-4" />}
                  label="Loop queue"
                />
                <Toggle
                  active={prefs.shuffle}
                  onClick={() => setPlayerPrefs({ shuffle: !prefs.shuffle })}
                  icon={<Shuffle className="h-4 w-4" />}
                  label="Shuffle"
                />
                <Toggle
                  active={player.screenOff}
                  onClick={() => player.setScreenOff(!player.screenOff)}
                  icon={<Moon className="h-4 w-4" />}
                  label="Screen off"
                />
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2">
                <label className="surface-card flex items-center gap-2 rounded-xl px-3 py-2 text-xs">
                  <Gauge className="h-4 w-4 text-app-muted" />
                  <span className="sr-only">Playback speed</span>
                  <select
                    value={prefs.speed}
                    onChange={(event) => {
                      const speed = Number(event.target.value);
                      setPlayerPrefs({ speed });
                      player.setSpeed(speed);
                    }}
                    className="w-full bg-transparent text-app-text outline-none"
                  >
                    {SPEEDS.map((speed) => (
                      <option key={speed} value={speed} className="bg-app-surface">
                        {speed.toFixed(2).replace(/0$/, "")}x
                      </option>
                    ))}
                  </select>
                </label>
                <label className="surface-card flex items-center gap-2 rounded-xl px-3 py-2 text-xs">
                  <Timer className="h-4 w-4 text-app-muted" />
                  <span className="sr-only">Sleep timer</span>
                  <select
                    value=""
                    onChange={(event) => {
                      const minutes = event.target.value ? Number(event.target.value) : null;
                      player.setSleepTimer(minutes);
                    }}
                    className="w-full bg-transparent text-app-text outline-none"
                  >
                    <option value="" className="bg-app-surface">
                      {player.sleepEndsAt ? "Sleep timer running" : "Sleep timer"}
                    </option>
                    {SLEEP_OPTIONS.map((minutes) => (
                      <option key={minutes} value={minutes} className="bg-app-surface">
                        {minutes} min
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              {player.sleepEndsAt && (
                <button
                  type="button"
                  onClick={() => player.setSleepTimer(null)}
                  className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-app-border px-3 py-1.5 text-[11px] text-app-muted hover:text-app-text"
                >
                  <Timer className="h-3.5 w-3.5" /> Cancel sleep timer
                </button>
              )}

              <div className="surface-card mt-3 flex items-center justify-between rounded-xl px-3 py-2.5 text-xs">
                <span className="text-app-muted">
                  This session <span className="text-app-text">{player.sessionMinutes}m</span>
                  {player.activeBlock && (
                    <>
                      {" · "}
                      {Math.max(0, player.activeBlock.requiredMinutes - player.sessionMinutes)}m to merit
                    </>
                  )}
                </span>
                <span className="font-mono text-app-accent">+{estimate} XP</span>
              </div>

              {player.queue.length > 1 && (
                <div className="mt-5">
                  <div className="flex items-center justify-between">
                    <p className="eyebrow">Queue · {player.queueLabel || "session"}</p>
                    <span className="text-[11px] text-app-muted">{player.queue.length} items</span>
                  </div>
                  <ul className="mt-2 divide-y divide-app-border overflow-hidden rounded-xl border border-app-border">
                    {player.queue.map((item, index) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => player.play(item, { queue: player.queue, label: player.queueLabel })}
                          className={cn(
                            "flex w-full items-center gap-3 px-3 py-2 text-left text-sm",
                            item.id === current.id ? "bg-app-accentSoft text-app-text" : "text-app-muted hover:bg-app-elevated",
                          )}
                        >
                          <span className="w-4 font-mono text-[11px]">{item.id === current.id ? "▶" : index + 1}</span>
                          <span className="min-w-0 flex-1 truncate">{item.title}</span>
                          <span className="text-[11px]">{INTENT_LABELS[item.intent]}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function Toggle({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex items-center justify-center gap-2 rounded-xl border px-2 py-2.5 text-xs transition-colors",
        active
          ? "border-app-accentLine bg-app-accentSoft text-app-accent"
          : "border-app-border bg-app-surface text-app-muted hover:text-app-text",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
