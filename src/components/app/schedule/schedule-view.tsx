"use client";

import { useState } from "react";
import { CalendarDays, Check, ChevronLeft, ChevronRight, Clock, Download, Play, Plus, Trash2 } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { useNow } from "@/hooks/use-clock";
import { PageHeader, EmptyState } from "@/components/app/ui-kit";
import { CompanionChip } from "@/components/app/character/character-card";
import { ScheduleDialog } from "@/components/app/dialogs/media-dialogs";
import { usePlaybackGate } from "@/components/app/playback-gate";
import { completeBlock, deleteBlock } from "@/lib/store/actions";
import {
  blockMinutes,
  blockWindow,
  buildICS,
  downloadTextFile,
  isCompleted,
  monthGrid,
  occurrencesForDate,
  occurrencesInRange,
  timeToMinutes,
  type Occurrence,
} from "@/lib/schedule";
import { dateKey, formatTime, formatTimeRange, relativeDayLabel, WEEKDAY_SHORT } from "@/lib/format";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const HOUR_START = 4;
const HOUR_END = 23;
const HOUR_HEIGHT = 56;
const ALL_DAY_START = HOUR_START * 60;

type ViewMode = "day" | "week" | "month";

export function ScheduleView() {
  const state = useAppState();
  const now = useNow(30_000);
  const { startBlock } = usePlaybackGate();
  const [view, setView] = useState<ViewMode>("day");
  const [anchorKey, setAnchorKey] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const reference = now ?? new Date(0);
  const anchor = anchorKey ? new Date(`${anchorKey}T12:00:00`) : reference;
  const dayKey = dateKey(anchor);

  const dayOccurrences = occurrencesForDate(state.blocks, anchor);

  const shift = (direction: -1 | 1) => {
    const next = new Date(anchor);
    if (view === "day") next.setDate(next.getDate() + direction);
    else if (view === "week") next.setDate(next.getDate() + direction * 7);
    else next.setMonth(next.getMonth() + direction);
    setAnchorKey(dateKey(next));
  };

  const targetLabel = (occurrence: Occurrence) => {
    const block = occurrence.block;
    if (block.targetType === "video") {
      return state.media.find((item) => item.id === block.targetId)?.title ?? "Removed video";
    }
    const folder = state.folders.find((entry) => entry.id === block.targetId);
    return folder ? `${folder.iconEmoji} ${folder.name}` : "Removed playlist";
  };

  const exportICS = (occurrence: Occurrence) => {
    downloadTextFile(
      `${occurrence.block.title.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.ics`,
      buildICS(occurrence.block, reference),
      "text/calendar;charset=utf-8",
    );
  };

  return (
    <div>
      <PageHeader
        eyebrow="Intentional calendar"
        title="Schedule"
        description="Blocks lock their target until the window opens. Start inside the window to earn merit; reschedule instead of cheating the clock."
        actions={
          <>
            <CompanionChip className="hidden sm:flex" />
            <button type="button" onClick={() => setDialogOpen(true)} className="flex items-center gap-1.5 rounded-full bg-app-accent px-3.5 py-2 text-xs font-medium text-app-accentInk">
              <Plus className="h-3.5 w-3.5" /> New block
            </button>
          </>
        }
      />

      <div className="surface-card rounded-2xl p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <button type="button" onClick={() => shift(-1)} aria-label="Previous" className="grid h-8 w-8 place-items-center rounded-full border border-app-border text-app-muted">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setAnchorKey(dateKey(new Date()))}
              className="rounded-full border border-app-border px-2.5 py-1 text-[11px] text-app-text"
            >
              Today
            </button>
            <button type="button" onClick={() => shift(1)} aria-label="Next" className="grid h-8 w-8 place-items-center rounded-full border border-app-border text-app-muted">
              <ChevronRight className="h-4 w-4" />
            </button>
            <span className="ml-2 text-sm font-medium">
              {!now
                ? "Loading…"
                : view === "month"
                  ? anchor.toLocaleDateString(undefined, { month: "long", year: "numeric" })
                  : anchor.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}
            </span>
          </div>
          <div className="flex gap-1 rounded-full border border-app-border p-0.5">
            {(["day", "week", "month"] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setView(mode)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] capitalize",
                  view === mode ? "bg-app-accentSoft text-app-accent" : "text-app-muted",
                )}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {!now ? (
          <div className="mt-3 h-64 animate-pulse rounded-xl bg-app-elevated" />
        ) : view === "day" ? (
          <DayTimeline occurrences={dayOccurrences} anchor={anchor} reference={reference} />
        ) : view === "week" ? (
          <WeekGrid anchor={anchor} reference={reference} blocks={state.blocks} onPick={(date) => { setAnchorKey(dateKey(date)); setView("day"); }} />
        ) : (
          <MonthGrid anchor={anchor} reference={reference} onPick={(date) => { setAnchorKey(dateKey(date)); setView("day"); }} />
        )}
      </div>

      <section className="mt-4">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="eyebrow">Agenda · {relativeDayLabel(anchor, reference)}</h2>
          <span className="font-mono text-[11px] text-app-muted">{dayOccurrences.length} blocks</span>
        </div>
        {dayOccurrences.length === 0 ? (
          <EmptyState
            title="Nothing scheduled for this day"
            description="A block takes one video or a whole folder, a focus objective, and a reminder lead time."
            action={<button type="button" onClick={() => setDialogOpen(true)} className="rounded-full bg-app-accent px-3 py-1.5 text-xs font-medium text-app-accentInk">Schedule a block</button>}
          />
        ) : (
          <ul className="space-y-2">
            {dayOccurrences.map((occurrence) => {
              const block = occurrence.block;
              const window = blockWindow(block, reference);
              const completed = isCompleted(block, occurrence.dateKey);
              const open = window.state === "open" && window.occurrence?.dateKey === occurrence.dateKey;
              return (
                <li key={`${block.id}-${occurrence.dateKey}`} className="surface-card rounded-2xl p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 font-mono text-[11px] text-app-accent2">
                        <Clock className="h-3 w-3" />
                        {formatTimeRange(block.startTime, block.endTime)} · {block.recurrence === "weekly" ? "weekly" : "one-off"}
                        {completed && <span className="ml-1 text-app-accent">· completed</span>}
                      </p>
                      <p className="truncate text-sm font-medium">{block.title}</p>
                      <p className="truncate text-[11px] text-app-muted">{targetLabel(occurrence)}</p>
                      {block.focusObjective && (
                        <p className="mt-1 border-l border-app-accentLine pl-2 text-[11px] italic text-app-muted">
                          {block.focusObjective}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      {open && !completed && (
                        <button type="button" onClick={() => startBlock(block)} className="flex items-center gap-1 rounded-full bg-app-accent px-2.5 py-1.5 text-[11px] font-medium text-app-accentInk">
                          <Play className="h-3 w-3" fill="currentColor" /> Start
                        </button>
                      )}
                      {!completed && (
                        <button
                          type="button"
                          onClick={() => {
                            const key = view === "day" ? dayKey : occurrence.dateKey;
                            if (completeBlock(block.id, key)) toast.success("Block completed: +50 XP, +2 discipline.");
                          }}
                          className="grid h-8 w-8 place-items-center rounded-full border border-app-border text-app-accent"
                          aria-label="Mark complete"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => exportICS(occurrence)}
                        className="grid h-8 w-8 place-items-center rounded-full border border-app-border text-app-muted hover:text-app-text"
                        aria-label="Export .ics"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteBlock(block.id);
                          toast.success("Block removed. Its target is free again.");
                        }}
                        className="grid h-8 w-8 place-items-center rounded-full border border-app-border text-app-muted hover:text-red-500"
                        aria-label="Delete block"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <p className="mt-4 flex items-center gap-1.5 text-[11px] text-app-muted">
        <CalendarDays className="h-3 w-3" /> Export a block to Apple or Google Calendar so your phone notifies you even when this tab is closed.
      </p>

      <ScheduleDialog key={dialogOpen ? "open" : "closed"} open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  );
}

function DayTimeline({ occurrences, anchor, reference }: { occurrences: Occurrence[]; anchor: Date; reference: Date }) {
  const hours = Array.from({ length: HOUR_END - HOUR_START + 1 }, (_, index) => HOUR_START + index);
  const visible = occurrences.filter((occurrence) => timeToMinutes(occurrence.block.startTime) < (HOUR_END + 1) * 60);

  const lanes: number[] = [];
  const placed = [...visible]
    .sort((a, b) => timeToMinutes(a.block.startTime) - timeToMinutes(b.block.startTime))
    .map((occurrence) => {
      const start = timeToMinutes(occurrence.block.startTime);
      const end = start + blockMinutes(occurrence.block);
      let lane = lanes.findIndex((laneEnd) => laneEnd <= start);
      if (lane === -1) {
        lane = lanes.length;
        lanes.push(end);
      } else {
        lanes[lane] = end;
      }
      return { occurrence, lane, start, end };
    });
  const laneCount = Math.max(1, lanes.length);

  return (
    <div className="relative mt-3 overflow-hidden rounded-xl border border-app-border bg-app-bg" style={{ height: (HOUR_END - HOUR_START + 1) * HOUR_HEIGHT }}>
      {hours.map((hour, index) => (
        <div key={hour} className="absolute inset-x-0 border-t border-app-border" style={{ top: index * HOUR_HEIGHT }}>
          <span className="absolute -top-2 left-1 bg-transparent px-1 font-mono text-[9px] text-app-muted">
            {hour.toString().padStart(2, "0")}:00
          </span>
        </div>
      ))}

      {placed.map(({ occurrence, lane, start, end }) => {
        const top = Math.max(0, ((start - ALL_DAY_START) / 60) * HOUR_HEIGHT);
        const height = Math.max(26, ((Math.min(end, (HOUR_END + 1) * 60) - start) / 60) * HOUR_HEIGHT - 4);
        const window = blockWindow(occurrence.block, reference);
        const completed = isCompleted(occurrence.block, occurrence.dateKey);
        const open = window.state === "open" && window.occurrence?.dateKey === occurrence.dateKey && !completed;
        return (
          <div
            key={`${occurrence.block.id}-${lane}`}
            className={cn(
              "absolute overflow-hidden rounded-lg border p-1.5 text-left",
              completed
                ? "border-app-accentLine bg-app-accentSoft"
                : open
                  ? "border-app-accent bg-app-accentSoft"
                  : "border-app-border bg-app-elevated",
            )}
            style={{
              top,
              height,
              left: `calc(${(lane / laneCount) * 100}% + 2.5rem)`,
              width: `calc(${100 / laneCount}% - 2.75rem)`,
            }}
            title={occurrence.block.focusObjective || occurrence.block.title}
          >
            <p className="font-mono text-[9px] text-app-muted">{formatTime(occurrence.block.startTime)}</p>
            <p className="truncate text-[11px] font-medium">{occurrence.block.title}</p>
          </div>
        );
      })}

      <div
        className="pointer-events-none absolute inset-x-0 border-t border-app-accent"
        style={{
          top: Math.max(0, Math.min((HOUR_END - HOUR_START + 1) * HOUR_HEIGHT, ((reference.getHours() * 60 + reference.getMinutes() - ALL_DAY_START) / 60) * HOUR_HEIGHT)),
        }}
      >
        <span className="absolute -top-1.5 right-1 h-2 w-2 rounded-full bg-app-accent" />
      </div>

      {visible.length === 0 && (
        <p className="absolute inset-x-0 top-1/2 -translate-y-1/2 px-6 text-center text-xs text-app-muted">
          {relativeDayLabel(anchor, reference)} is open. Blocks appear here between 04:00 and 23:00.
        </p>
      )}
    </div>
  );
}

function WeekGrid({
  anchor,
  reference,
  blocks,
  onPick,
}: {
  anchor: Date;
  reference: Date;
  blocks: Occurrence["block"][];
  onPick: (date: Date) => void;
}) {
  const start = new Date(anchor);
  start.setDate(start.getDate() - start.getDay());
  const days = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start);
    day.setDate(start.getDate() + index);
    return day;
  });

  return (
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-7">
      {days.map((day) => {
        const occurrences = occurrencesForDate(blocks, day);
        return (
          <button
            key={day.toISOString()}
            type="button"
            onClick={() => onPick(day)}
            className={cn(
              "min-h-[7rem] rounded-xl border p-2 text-left",
              day.toDateString() === reference.toDateString() ? "border-app-accentLine bg-app-accentSoft" : "border-app-border bg-app-bg",
            )}
          >
            <p className="text-[11px] text-app-muted">{WEEKDAY_SHORT[day.getDay()]}</p>
            <p className="font-mono text-sm">{day.getDate()}</p>
            <ul className="mt-1 space-y-0.5">
              {occurrences.map((occurrence) => (
                <li key={`${occurrence.block.id}-${occurrence.dateKey}`} className="rounded bg-app-elevated px-1 py-0.5">
                  <span className="block truncate text-[9px] text-app-muted">{formatTime(occurrence.block.startTime)}</span>
                  <span className="block truncate text-[10px]">{occurrence.block.title}</span>
                </li>
              ))}
            </ul>
          </button>
        );
      })}
    </div>
  );
}

function MonthGrid({ anchor, reference, onPick }: { anchor: Date; reference: Date; onPick: (date: Date) => void }) {
  const state = useAppState();
  const weeks = monthGrid(anchor);

  return (
    <div className="mt-3">
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_SHORT.map((label) => (
          <span key={label} className="font-mono text-[9px] uppercase text-app-muted">{label.slice(0, 1)}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {weeks.flat().map((day) => {
          const occurrences = occurrencesForDate(state.blocks, day);
          const completed = occurrences.filter((occurrence) => isCompleted(occurrence.block, occurrence.dateKey)).length;
          const inMonth = day.getMonth() === anchor.getMonth();
          const isToday = day.toDateString() === reference.toDateString();
          return (
            <button
              key={day.toISOString()}
              type="button"
              onClick={() => onPick(day)}
              className={cn(
                "flex min-h-[3.25rem] flex-col items-center justify-start rounded-lg border p-1 text-[11px]",
                inMonth ? "border-app-border bg-app-bg" : "border-transparent bg-transparent text-app-muted",
                isToday && "border-app-accentLine bg-app-accentSoft",
              )}
            >
              <span className={cn("font-mono", isToday && "text-app-accent")}>{day.getDate()}</span>
              <span className="mt-1 flex items-center gap-0.5">
                {occurrences.slice(0, 3).map((occurrence, index) => (
                  <span
                    key={`${occurrence.block.id}-${index}`}
                    className={cn(
                      "h-1.5 w-1.5 rounded-full",
                      completed > index ? "bg-app-accent" : "bg-app-border",
                    )}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
