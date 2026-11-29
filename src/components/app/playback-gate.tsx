"use client";

import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import Link from "next/link";
import type { MediaItem, ScheduleBlock } from "@/types/schema";
import { useAppState } from "@/hooks/use-app-state";
import { useNow } from "@/hooks/use-clock";
import { usePlayer, requiredMinutesFor } from "@/components/app/player/player-provider";
import { blockWindow, folderMedia, mediaLocks, type MediaLock } from "@/lib/schedule";
import { todayTotals } from "@/lib/merit";
import { expectedImpact } from "@/lib/merit";
import { updateBlock } from "@/lib/store/actions";
import { formatTime, relativeDayLabel, percent } from "@/lib/format";
import { INTENT_LABELS } from "@/types/schema";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Clock, Lock, Sparkles } from "lucide-react";
import { toast } from "sonner";

type RequestOptions = { queue?: MediaItem[]; label?: string };

type GateValue = {
  requestPlay: (media: MediaItem, options?: RequestOptions) => void;
  startBlock: (block: ScheduleBlock) => void;
};

const GateContext = createContext<GateValue | null>(null);

export function usePlaybackGate(): GateValue {
  const context = useContext(GateContext);
  if (!context) throw new Error("usePlaybackGate must be used inside <PlaybackGateProvider>");
  return context;
}

export function PlaybackGateProvider({ children }: { children: ReactNode }) {
  const state = useAppState();
  const player = usePlayer();
  const now = useNow(1000);
  const [pending, setPending] = useState<MediaItem | null>(null);
  const [locked, setLocked] = useState<{ media: MediaItem; lock: MediaLock } | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleStart, setRescheduleStart] = useState("07:00");
  const [rescheduleEnd, setRescheduleEnd] = useState("07:45");

  const requestPlay = useCallback(
    (media: MediaItem, options?: RequestOptions) => {
      if (player.screenOff) player.setScreenOff(false);
      const locks = mediaLocks(state.blocks, state.media, state.folders, new Date());
      const lock = locks[media.id];
      if (lock) {
        if (lock.state === "open") {
          player.play(media, {
            queue: options?.queue ?? [media],
            label: options?.label ?? lock.block.title,
            block: {
              block: lock.block,
              occurrenceKey: lock.occurrence.dateKey,
              requiredMinutes: requiredMinutesFor(lock.block),
              onSchedule: true,
            },
          });
          return;
        }
        const date = lock.occurrence ? lock.occurrence.dateKey : "";
        setLocked({ media, lock });
        setRescheduleDate(date);
        setRescheduleStart(lock.block.startTime);
        setRescheduleEnd(lock.block.endTime);
        return;
      }
      setPending(media);
    },
    [player, state.blocks, state.folders, state.media],
  );

  const startBlock = useCallback(
    (block: ScheduleBlock) => {
      const window = blockWindow(block, new Date());
      if (window.state === "upcoming" || window.state === "ended") {
        toast.message("This block is outside its window.", {
          description: window.occurrence
            ? `Opens ${relativeDayLabel(window.occurrence.start)} at ${formatTime(block.startTime)}.`
            : "Reschedule it from the schedule page.",
        });
        return;
      }
      const items = block.targetType === "video"
        ? state.media.filter((item) => item.id === block.targetId)
        : folderMedia(block, state.media, state.folders);
      if (items.length === 0) {
        toast.error("This block has no videos yet. Add a video to its folder first.");
        return;
      }
      player.play(items[0], {
        queue: items,
        label: block.title,
        block: {
          block,
          occurrenceKey: window.occurrence?.dateKey ?? "",
          requiredMinutes: requiredMinutesFor(block),
          onSchedule: true,
        },
      });
    },
    [player, state.folders, state.media],
  );

  const totals = todayTotals(state.character.watchLogs, now ?? new Date());
  const impact = pending ? expectedImpact(pending.intent, 10) : { xp: 0, hp: 0 };
  const totalMinutes = totals.growth + totals.neutral + totals.junk;
  const growthShare = percent(totals.growth, totalMinutes);

  const growthQueue = state.media.filter((item) => item.intent === "growth");

  const proceed = () => {
    if (!pending) return;
    player.play(pending, { queue: [pending], label: "Intentional session" });
    setPending(null);
  };

  const switchToGrowth = () => {
    if (growthQueue.length === 0) {
      toast.error("No growth items yet. Add one to your library first.");
      return;
    }
    player.play(growthQueue[0], { queue: growthQueue, label: "Growth queue" });
    setPending(null);
  };

  const saveReschedule = () => {
    if (!locked) return;
    if (!rescheduleDate) {
      toast.error("Pick a new date first.");
      return;
    }
    updateBlock(locked.lock.block.id, {
      recurrence: "once",
      dateISO: rescheduleDate,
      daysOfWeek: [],
      startTime: rescheduleStart,
      endTime: rescheduleEnd,
      status: "rescheduled",
    });
    setLocked(null);
    toast.success("Block moved. The item unlocks in its new window.");
  };

  return (
    <GateContext.Provider value={{ requestPlay, startBlock }}>
      {children}

      <Dialog open={Boolean(pending)} onOpenChange={(open) => !open && setPending(null)}>
        <DialogContent className="surface-card max-w-md border-app-border bg-app-surface text-app-text">
          <DialogTitle className="text-base font-semibold">One breath before you press play</DialogTitle>
          <DialogDescription className="text-sm text-app-muted">
            {pending?.title} · {pending ? INTENT_LABELS[pending.intent] : ""} · {pending?.formatTag}
          </DialogDescription>
          <div className="mt-3 rounded-xl border border-app-border bg-app-elevated p-3 text-sm">
            <p className="text-app-muted">
              Today: <span className="text-app-text">{Math.round(totals.growth)}m growth</span> ·{" "}
              {Math.round(totals.neutral)}m neutral · {Math.round(totals.junk)}m junk
            </p>
            <p className="mt-1 text-xs text-app-muted">
              {growthShare}% of today is growth{totalMinutes === 0 ? " — nothing logged yet" : ""}.
            </p>
          </div>
          <div className="mt-2 flex items-center justify-between rounded-xl border border-app-border px-3 py-2 text-xs">
            <span className="text-app-muted">Expected for 10 minutes</span>
            <span className="font-mono text-app-text">
              {impact.xp >= 0 ? `+${impact.xp}` : impact.xp} XP
              {impact.hp !== 0 && (
                <span className={impact.hp < 0 ? "ml-2 text-red-500" : "ml-2 text-app-accent"}>
                  {impact.hp > 0 ? `+${impact.hp}` : impact.hp} HP
                </span>
              )}
            </span>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={proceed} className="w-full">Proceed intentionally</Button>
            <Button variant="outline" onClick={switchToGrowth} className="w-full border-app-border bg-transparent text-app-text">
              Switch to growth queue
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(locked)} onOpenChange={(open) => !open && setLocked(null)}>
        <DialogContent className="surface-card max-w-md border-app-border bg-app-surface text-app-text">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <Lock className="h-4 w-4 text-app-accent" /> Locked until its window
          </DialogTitle>
          <DialogDescription className="text-sm text-app-muted">
            {locked?.lock.block.title} ·{" "}
            {locked?.lock.occurrence
              ? `${relativeDayLabel(locked.lock.occurrence.start, now ?? new Date())} at ${formatTime(locked.lock.block.startTime)}`
              : "scheduled"}
          </DialogDescription>

          {locked?.lock.occurrence && (
            <div className="mt-3 rounded-xl border border-app-border bg-app-elevated p-3">
              <p className="eyebrow flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" /> Opens in
              </p>
              <p className="mt-1 font-mono text-2xl">
                {countdown(locked.lock.occurrence.start.getTime() - (now?.getTime() ?? Date.now()) - 10 * 60_000)}
              </p>
              <p className="mt-1 text-xs text-app-muted">
                Focus objective: {locked.lock.block.focusObjective || "Not set"}
              </p>
            </div>
          )}

          <div className="mt-3 rounded-xl border border-app-border p-3">
            <p className="eyebrow">Reschedule instead</p>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <label className="col-span-2 flex flex-col gap-1">
                <span className="text-app-muted">New date</span>
                <input
                  type="date"
                  value={rescheduleDate}
                  onChange={(event) => setRescheduleDate(event.target.value)}
                  className="rounded-lg border border-app-border bg-app-bg px-2 py-1.5 text-app-text"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-app-muted">Start</span>
                <input
                  type="time"
                  value={rescheduleStart}
                  onChange={(event) => setRescheduleStart(event.target.value)}
                  className="rounded-lg border border-app-border bg-app-bg px-2 py-1.5 text-app-text"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="text-app-muted">End</span>
                <input
                  type="time"
                  value={rescheduleEnd}
                  onChange={(event) => setRescheduleEnd(event.target.value)}
                  className="rounded-lg border border-app-border bg-app-bg px-2 py-1.5 text-app-text"
                />
              </label>
            </div>
            <Button onClick={saveReschedule} size="sm" className="mt-2 w-full">Reschedule block</Button>
          </div>

          <Button asChild variant="ghost" className="mt-1 text-app-muted hover:text-app-text">
            <Link href="/schedule">Open the schedule</Link>
          </Button>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(player.celebration)} onOpenChange={(open) => !open && player.dismissCelebration()}>
        <DialogContent className="surface-card max-w-sm border-app-accentLine bg-app-surface text-center text-app-text">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-app-accentSoft text-app-accent">
            <Sparkles className="h-7 w-7" />
          </div>
          <DialogTitle className="mt-3 text-lg font-semibold">On-schedule merit</DialogTitle>
          <DialogDescription className="text-sm text-app-muted">
            {player.celebration?.title} finished inside its window.
          </DialogDescription>
          <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
            <Merit label="Bonus XP" value="+50" />
            <Merit label="Discipline" value="+2" />
            <Merit label="Streak" value={`${state.character.onScheduleStreak} days`} />
          </div>
          <Button onClick={player.dismissCelebration} className="mt-4 w-full">Keep going</Button>
        </DialogContent>
      </Dialog>
    </GateContext.Provider>
  );
}

function Merit({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-app-border bg-app-elevated p-2">
      <p className="font-mono text-sm text-app-accent">{value}</p>
      <p className="text-[11px] text-app-muted">{label}</p>
    </div>
  );
}

function countdown(ms: number): string {
  if (ms <= 0) return "0:00";
  const totalMinutes = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const seconds = Math.floor((ms % 60_000) / 1000);
  if (hours > 0) return `${hours}h ${minutes.toString().padStart(2, "0")}m`;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}
