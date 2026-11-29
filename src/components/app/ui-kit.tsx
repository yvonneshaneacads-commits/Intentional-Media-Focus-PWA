"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { CalendarPlus, ListPlus, Lock, Play } from "lucide-react";
import type { MediaItem, MediaStatus } from "@/types/schema";
import { INTENT_LABELS } from "@/types/schema";
import { useAppState } from "@/hooks/use-app-state";
import { useNow } from "@/hooks/use-clock";
import { mediaLocks } from "@/lib/schedule";
import { formatDuration, formatTime, relativeDayLabel } from "@/lib/format";
import { folderPath } from "@/lib/library";
import { usePlaybackGate } from "@/components/app/playback-gate";
import { SaveToPlaylistDialog, ScheduleDialog } from "@/components/app/dialogs/media-dialogs";
import { cn } from "@/lib/utils";

export function useMediaLocks() {
  const state = useAppState();
  const now = useNow(30_000);
  return useMemo(
    () => mediaLocks(state.blocks, state.media, state.folders, now ?? new Date(0)),
    [state.blocks, state.media, state.folders, now],
  );
}

export function IntentBadge({ intent, className }: { intent: MediaItem["intent"]; className?: string }) {
  const tone =
    intent === "growth"
      ? "border-app-accentLine bg-app-accentSoft text-app-accent"
      : intent === "neutral"
        ? "border-app-border bg-app-elevated text-app-accent2"
        : "border-red-500/30 bg-red-500/10 text-red-500";
  return (
    <span className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium", tone, className)}>
      {INTENT_LABELS[intent]}
    </span>
  );
}

export function StatusBadge({ status }: { status: MediaStatus }) {
  return (
    <span className="rounded-full border border-app-border px-2 py-0.5 text-[10px] text-app-muted">{status}</span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1 text-balance text-2xl font-semibold tracking-tight md:text-[32px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm leading-relaxed text-app-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-app-border bg-app-surface p-6 text-center">
      <p className="text-sm font-medium">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-app-muted">{description}</p>
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  );
}

export function MediaRow({
  media,
  lock,
  showFolder = true,
  selected,
  onToggleSelected,
}: {
  media: MediaItem;
  lock?: { block: { id: string; title: string; startTime: string }; occurrence: { start: Date }; state: "upcoming" | "open" };
  showFolder?: boolean;
  selected?: boolean;
  onToggleSelected?: (id: string) => void;
}) {
  const state = useAppState();
  const { requestPlay } = usePlaybackGate();
  const [saveOpen, setSaveOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);

  return (
    <div className="flex items-center gap-3 py-2.5">
      {onToggleSelected && (
        <button
          type="button"
          onClick={() => onToggleSelected(media.id)}
          aria-pressed={selected}
          aria-label={selected ? "Remove from queue" : "Add to queue"}
          className={cn(
            "grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[10px]",
            selected ? "border-app-accent bg-app-accent text-app-accentInk" : "border-app-border text-transparent",
          )}
        >
          ✓
        </button>
      )}
      <button
        type="button"
        onClick={() => requestPlay(media, { queue: [media], label: state.session.queueLabel })}
        className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-app-border"
        aria-label={`Play ${media.title}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={media.thumbnailUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
        <span className="absolute inset-0 grid place-items-center bg-black/30 text-white opacity-0 transition-opacity hover:opacity-100">
          {lock ? <Lock className="h-4 w-4" /> : <Play className="h-4 w-4" fill="currentColor" />}
        </span>
        {lock && (
          <span className="absolute inset-0 grid place-items-center bg-black/55 text-white">
            <Lock className="h-4 w-4" />
          </span>
        )}
      </button>

      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-medium leading-snug">{media.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-app-muted">
          <span className="truncate">{media.channelTitle}</span>
          {media.durationSeconds > 0 && <span>· {formatDuration(media.durationSeconds)}</span>}
          <IntentBadge intent={media.intent} />
          <span className="rounded-full border border-app-border px-2 py-0.5 text-[10px]">{media.formatTag}</span>
          {showFolder && media.folderId && <span className="truncate">· {folderPath(state.folders, media.folderId)}</span>}
        </div>
        {lock && (
          <p className="mt-1 text-[11px] text-app-accent2">
            {lock.state === "open" ? "Window open — play to earn merit" : `Scheduled ${relativeDayLabel(lock.occurrence.start)} · ${formatTime(lock.block.startTime)}`}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-0.5">
        <button
          type="button"
          onClick={() => setSaveOpen(true)}
          aria-label={`Save ${media.title} to a playlist`}
          className="grid h-9 w-9 place-items-center rounded-full text-app-muted hover:bg-app-elevated hover:text-app-text"
        >
          <ListPlus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setScheduleOpen(true)}
          aria-label={`Schedule ${media.title}`}
          className="grid h-9 w-9 place-items-center rounded-full text-app-muted hover:bg-app-elevated hover:text-app-text"
        >
          <CalendarPlus className="h-4 w-4" />
        </button>
      </div>

      <SaveToPlaylistDialog media={media} open={saveOpen} onOpenChange={setSaveOpen} />
      <ScheduleDialog
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        initialTargetType="video"
        initialTargetId={media.id}
        initialTitle={media.title}
      />
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-xs text-app-accent hover:underline">
      {children}
    </Link>
  );
}
