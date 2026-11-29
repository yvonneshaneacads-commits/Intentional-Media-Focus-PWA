"use client";

import Link from "next/link";
import { ArrowUpRight, CalendarDays, CheckCircle2, Lock, Play, Repeat } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { useNow } from "@/hooks/use-clock";
import { usePlaybackGate } from "@/components/app/playback-gate";
import { IntentBadge, TextLink } from "@/components/app/ui-kit";
import { CharacterCard } from "@/components/app/character/character-card";
import { MOOD_COPY, useCharacterSummary } from "@/components/app/character/use-character";
import type { MediaItem, PlaylistFolder, WidgetKey } from "@/types/schema";
import { INTENT_LABELS, WIDGET_LABELS, ALL_WIDGETS } from "@/types/schema";
import { folderMedia, rootFolders } from "@/lib/library";
import {
  blockWindow,
  isCompleted,
  occurrencesInRange,
  targetMedia,
} from "@/lib/schedule";
import { formatTime, formatTimeRange, relativeDayLabel, clamp } from "@/lib/format";
import { weeklyTotals } from "@/lib/merit";
import { setPlayerPrefs, setVisibleWidgets, moveWidget } from "@/lib/store/actions";
import { cn } from "@/lib/utils";

export function WidgetFrame({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("surface-card rounded-3xl p-4", className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="eyebrow">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------ today schedule ----------------------------- */

export function TodayScheduleWidget() {
  const state = useAppState();
  const now = useNow(30_000);
  const { startBlock } = usePlaybackGate();
  const reference = now ?? new Date(0);

  const today = new Date(reference);
  const todays = occurrencesInRange(
    state.blocks,
    new Date(today.getFullYear(), today.getMonth(), today.getDate()),
    new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59),
  );
  const week = occurrencesInRange(state.blocks, reference, new Date(reference.getTime() + 7 * 86_400_000)).slice(0, 3);
  const list = todays.length ? todays : week;

  return (
    <WidgetFrame
      title="Today's blocks"
      action={<TextLink href="/schedule">Calendar <ArrowUpRight className="inline h-3 w-3" /></TextLink>}
    >
      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-app-border p-4 text-xs text-app-muted">
          No blocks yet. Schedule one and its video locks until the window opens.
        </p>
      ) : (
        <ul className="space-y-2">
          {list.map((occurrence) => {
            const block = occurrence.block;
            const window = blockWindow(block, reference);
            const done = isCompleted(block, occurrence.dateKey);
            const open = window.state === "open" && window.occurrence?.dateKey === occurrence.dateKey;
            const target =
              block.targetType === "video"
                ? targetMedia(block, state.media)
                : state.folders.find((folder) => folder.id === block.targetId);
            return (
              <li key={`${block.id}-${occurrence.dateKey}`} className="rounded-2xl border border-app-border bg-app-bg p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-app-accent2">
                      {relativeDayLabel(occurrence.start, reference)} · {formatTimeRange(block.startTime, block.endTime)}
                    </p>
                    <p className="truncate text-sm font-medium">{block.title}</p>
                    <p className="truncate text-[11px] text-app-muted">
                      {target ? ("title" in target ? target.title : `${target.iconEmoji} ${target.name}`) : "Target removed"}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {done ? (
                      <span className="flex items-center gap-1 text-[11px] text-app-accent">
                        <CheckCircle2 className="h-3.5 w-3.5" /> done
                      </span>
                    ) : open ? (
                      <button
                        type="button"
                        onClick={() => startBlock(block)}
                        className="flex items-center gap-1 rounded-full bg-app-accent px-3 py-1.5 text-[11px] font-medium text-app-accentInk"
                      >
                        <Play className="h-3 w-3" fill="currentColor" /> Start
                      </button>
                    ) : window.state === "upcoming" && window.occurrence?.dateKey === occurrence.dateKey ? (
                      <span className="flex items-center gap-1 text-[11px] text-app-accent2">
                        <Lock className="h-3 w-3" /> locked
                      </span>
                    ) : (
                      <span className="text-[11px] text-app-muted">{window.state === "ended" ? "past" : "later"}</span>
                    )}
                  </div>
                </div>
                {block.focusObjective && (
                  <p className="mt-1.5 line-clamp-2 border-l border-app-accentLine pl-2 text-[11px] italic text-app-muted">
                    {block.focusObjective}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </WidgetFrame>
  );
}

/* ------------------------------ channel strip ------------------------------ */

export function ChannelCatalogWidget() {
  const state = useAppState();
  return (
    <WidgetFrame
      title="Curated channels"
      action={<TextLink href="/channels">All channels <ArrowUpRight className="inline h-3 w-3" /></TextLink>}
    >
      {state.channels.length === 0 ? (
        <p className="rounded-xl border border-dashed border-app-border p-4 text-xs text-app-muted">
          Paste a channel link you trust. No algorithm, no autoplay.
        </p>
      ) : (
        <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {state.channels.slice(0, 8).map((channel) => (
            <Link
              key={channel.id}
              href="/channels"
              className="w-[9.5rem] shrink-0 rounded-2xl border border-app-border bg-app-bg p-3 hover:border-app-accentLine"
            >
              <div className="flex items-center gap-2">
                {channel.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={channel.avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
                ) : (
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-app-accentSoft text-xs font-semibold text-app-accent">
                    {channel.name.slice(0, 2).toUpperCase()}
                  </span>
                )}
                <IntBadge intent={channel.defaultIntent} />
              </div>
              <p className="mt-2 truncate text-sm font-medium">{channel.name}</p>
              <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-app-muted">
                {channel.customBio || channel.tags.join(" · ") || channel.handle}
              </p>
            </Link>
          ))}
        </div>
      )}
    </WidgetFrame>
  );
}

function IntBadge({ intent }: { intent: MediaItem["intent"] }) {
  return <IntentBadge intent={intent} className="ml-auto" />;
}

/* ------------------------------- playlists -------------------------------- */

export function PlaylistsWidget() {
  const state = useAppState();
  const { requestPlay } = usePlaybackGate();
  const pinned = state.folders.filter((folder) => folder.isPinned);
  const list = pinned.length ? pinned : rootFolders(state.folders).slice(0, 4);

  const loopFolder = (folder: PlaylistFolder) => {
    const items = folderMedia(state.folders, state.media, folder.id);
    if (items.length === 0) return;
    setPlayerPrefs({ loopQueue: true });
    requestPlay(items[0], { queue: items, label: folder.name });
  };

  return (
    <WidgetFrame
      title="Pinned playlists"
      action={<TextLink href="/library">Library <ArrowUpRight className="inline h-3 w-3" /></TextLink>}
    >
      {list.length === 0 ? (
        <p className="rounded-xl border border-dashed border-app-border p-4 text-xs text-app-muted">
          Create a folder such as <em>Academics &gt; CS &amp; AI</em> and pin it here.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {list.map((folder) => {
            const items = folderMedia(state.folders, state.media, folder.id);
            const growth = items.filter((item) => item.intent === "growth").length;
            return (
              <li key={folder.id} className="flex items-center gap-3 rounded-xl border border-app-border bg-app-bg px-3 py-2">
                <span className="text-lg" aria-hidden>{folder.iconEmoji}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{folder.name}</p>
                  <p className="text-[11px] text-app-muted">
                    {items.length} items · {growth} growth{folder.defaultLoop ? " · loops by default" : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loopFolder(folder)}
                  disabled={items.length === 0}
                  className="grid h-9 w-9 place-items-center rounded-full border border-app-border text-app-accent disabled:opacity-40"
                  aria-label={`Loop ${folder.name}`}
                >
                  <Repeat className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetFrame>
  );
}

/* --------------------------------- ratio ---------------------------------- */

const INTENT_COLORS: Record<MediaItem["intent"], string> = {
  growth: "var(--app-accent)",
  neutral: "var(--app-accent-2)",
  junk: "#f87171",
};

export function RatioAnalyticsWidget() {
  const state = useAppState();
  const now = useNow(60_000);
  const reference = now ?? new Date(0);
  const totals = weeklyTotals(state.character.watchLogs, reference);
  const total = totals.growth + totals.neutral + totals.junk;

  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(reference.getTime() - (6 - index) * 86_400_000);
    const logs = state.character.watchLogs.filter(
      (log) => new Date(log.timestamp).toDateString() === date.toDateString(),
    );
    return {
      label: date.toLocaleDateString(undefined, { weekday: "narrow" }),
      growth: logs.filter((log) => log.intent === "growth").reduce((sum, log) => sum + log.minutesWatched, 0),
      neutral: logs.filter((log) => log.intent === "neutral").reduce((sum, log) => sum + log.minutesWatched, 0),
      junk: logs.filter((log) => log.intent === "junk").reduce((sum, log) => sum + log.minutesWatched, 0),
    };
  });
  const peak = Math.max(60, ...days.map((day) => day.growth + day.neutral + day.junk));

  return (
    <WidgetFrame title="7-day growth vs junk" action={<span className="font-mono text-[11px] text-app-muted">{Math.round(total)}m</span>}>
      <div className="flex h-3 overflow-hidden rounded-full bg-app-elevated">
        {(["growth", "neutral", "junk"] as const).map((intent) => (
          <div
            key={intent}
            style={{ width: `${total ? (totals[intent] / total) * 100 : 0}%`, background: INTENT_COLORS[intent] }}
            aria-label={`${INTENT_LABELS[intent]} ${Math.round(totals[intent])} minutes`}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px]">
        {(["growth", "neutral", "junk"] as const).map((intent) => (
          <span key={intent} className="flex items-center gap-1.5 text-app-muted">
            <span className="h-2 w-2 rounded-full" style={{ background: INTENT_COLORS[intent] }} />
            {INTENT_LABELS[intent]} <span className="font-mono text-app-text">{Math.round(totals[intent])}m</span>
          </span>
        ))}
      </div>

      <div className="mt-4 flex h-24 items-end gap-2">
        {days.map((day, index) => {
          const sum = day.growth + day.neutral + day.junk;
          return (
            <div key={index} className="flex flex-1 flex-col items-center gap-1">
              <div className="flex w-full flex-1 flex-col justify-end overflow-hidden rounded-md bg-app-elevated">
                {(["growth", "neutral", "junk"] as const).map((intent) => (
                  <div
                    key={intent}
                    style={{ height: `${clamp((day[intent] / peak) * 100, 0, 100)}%`, background: INTENT_COLORS[intent] }}
                    className="w-full"
                  />
                ))}
                {sum === 0 && <div className="h-1 w-full rounded bg-app-border" />}
              </div>
              <span className="font-mono text-[9px] text-app-muted">{day.label}</span>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-app-muted">
        Junk above 30% costs HP — the companion dims before you notice the hours.
      </p>
    </WidgetFrame>
  );
}

/* -------------------------------- watch log -------------------------------- */

export function WatchLogWidget() {
  const state = useAppState();
  const logs = state.character.watchLogs.slice(0, 6);
  const summary = useCharacterSummary();
  return (
    <WidgetFrame title="Recent merit log" action={<span className="text-[11px] text-app-muted">{MOOD_COPY[summary.mood].label}</span>}>
      {logs.length === 0 ? (
        <p className="rounded-xl border border-dashed border-app-border p-4 text-xs text-app-muted">
          Nothing logged yet. Minutes only count while the player is actually running.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {logs.map((log) => {
            const media = state.media.find((item) => item.id === log.mediaId);
            return (
              <li key={log.id} className="flex items-center gap-2 border-b border-app-border pb-1.5 text-xs last:border-0">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: INTENT_COLORS[log.intent] }} />
                <span className="min-w-0 flex-1 truncate text-app-text">{media?.title ?? "Removed item"}</span>
                <span className="font-mono text-[11px] text-app-muted">{log.minutesWatched}m</span>
                {log.wasOnSchedule && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-app-accent" aria-label="on schedule" />}
              </li>
            );
          })}
        </ul>
      )}
    </WidgetFrame>
  );
}

export const WIDGET_COMPONENTS: Record<WidgetKey, React.ComponentType> = {
  character: CharacterCard,
  todaySchedule: TodayScheduleWidget,
  channelCatalog: ChannelCatalogWidget,
  playlists: PlaylistsWidget,
  ratioAnalytics: RatioAnalyticsWidget,
  watchLog: WatchLogWidget,
};

/* -------------------------------- edit mode ------------------------------- */

export function LayoutEditor({ onDone }: { onDone: () => void }) {
  const state = useAppState();
  const visible = state.theme.visibleWidgets;

  const toggle = (widget: WidgetKey) => {
    const next = visible.includes(widget) ? visible.filter((entry) => entry !== widget) : [...visible, widget];
    setVisibleWidgets(next);
  };

  return (
    <div className="surface-card mb-4 rounded-3xl p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="eyebrow">Edit layout</p>
          <p className="mt-1 text-xs text-app-muted">Order and visibility save instantly on this device.</p>
        </div>
        <button type="button" onClick={onDone} className="rounded-full bg-app-accent px-3 py-1.5 text-xs font-medium text-app-accentInk">
          Done
        </button>
      </div>
      <ul className="mt-3 space-y-1.5">
        {ALL_WIDGETS.map((widget) => {
          const included = visible.includes(widget);
          const index = visible.indexOf(widget);
          return (
            <li key={widget} className="flex items-center gap-2 rounded-xl border border-app-border bg-app-bg px-2 py-1.5">
              <button
                type="button"
                onClick={() => toggle(widget)}
                aria-pressed={included}
                className={cn(
                  "grid h-5 w-5 place-items-center rounded border text-[10px]",
                  included ? "border-app-accent bg-app-accent text-app-accentInk" : "border-app-border text-transparent",
                )}
                aria-label={`${included ? "Hide" : "Show"} ${WIDGET_LABELS[widget]}`}
              >
                ✓
              </button>
              <span className="flex-1 text-xs">{WIDGET_LABELS[widget]}</span>
              <button
                type="button"
                disabled={!included || index <= 0}
                onClick={() => moveWidget(widget, -1)}
                className="grid h-7 w-7 place-items-center rounded border border-app-border text-xs text-app-muted disabled:opacity-30"
                aria-label="Move up"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={!included || index === visible.length - 1}
                onClick={() => moveWidget(widget, 1)}
                className="grid h-7 w-7 place-items-center rounded border border-app-border text-xs text-app-muted disabled:opacity-30"
                aria-label="Move down"
              >
                ↓
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-app-muted">
        <CalendarDays className="h-3 w-3" /> Hidden widgets stay hidden on every page until you re-enable them.
      </p>
    </div>
  );
}
