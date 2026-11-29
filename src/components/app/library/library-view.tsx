"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, FolderPlus, ListMusic, Pin, Play, Repeat, Trash2 } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { useMediaLocks, MediaRow, PageHeader, EmptyState } from "@/components/app/ui-kit";
import { AddMediaDialog, FolderDialog, ScheduleDialog } from "@/components/app/dialogs/media-dialogs";
import { usePlaybackGate } from "@/components/app/playback-gate";
import { deleteFolder, setPlayerPrefs, updateFolder } from "@/lib/store/actions";
import { folderMedia, folderPath, folderTree } from "@/lib/library";
import { FORMAT_TAGS, MEDIA_STATUSES, type IntentCategory, type MediaStatus } from "@/types/schema";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const ALL = "all";

export function LibraryView() {
  const state = useAppState();
  const locks = useMediaLocks();
  const { requestPlay } = usePlaybackGate();
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [intent, setIntent] = useState<IntentCategory | typeof ALL>(ALL);
  const [format, setFormat] = useState<string>(ALL);
  const [status, setStatus] = useState<MediaStatus | typeof ALL>(ALL);
  const [addOpen, setAddOpen] = useState(false);
  const [folderOpen, setFolderOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [queueMode, setQueueMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const tree = useMemo(() => folderTree(state.folders), [state.folders]);
  const activeFolder = selectedFolder ? state.folders.find((folder) => folder.id === selectedFolder) ?? null : null;
  const scoped = activeFolder ? folderMedia(state.folders, state.media, activeFolder.id) : state.media;

  const filtered = scoped.filter((item) => {
    if (intent !== ALL && item.intent !== intent) return false;
    if (format !== ALL && item.formatTag !== format) return false;
    if (status !== ALL && item.status !== status) return false;
    return true;
  });

  const toggleSelected = (id: string) => {
    setSelected((current) => (current.includes(id) ? current.filter((entry) => entry !== id) : [...current, id]));
  };

  const playQueue = () => {
    const items = selected
      .map((id) => state.media.find((item) => item.id === id))
      .filter((item): item is NonNullable<typeof item> => Boolean(item));
    if (items.length === 0) {
      toast.error("Pick a few items first.");
      return;
    }
    requestPlay(items[0], { queue: items, label: "Session queue" });
    setQueueMode(false);
    setSelected([]);
  };

  const loopFolder = () => {
    const items = activeFolder ? folderMedia(state.folders, state.media, activeFolder.id) : state.media;
    if (items.length === 0) {
      toast.error("This folder has no videos yet.");
      return;
    }
    setPlayerPrefs({ loopQueue: true });
    requestPlay(items[0], { queue: items, label: activeFolder?.name ?? "Library" });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Playlist vault"
        title="Library"
        description="Nested folders, explicit intent and a queue you build yourself. Every item is playable unless a scheduled block has claimed it."
        actions={
          <>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="rounded-full bg-app-accent px-3.5 py-2 text-xs font-medium text-app-accentInk"
            >
              Add video
            </button>
            <button
              type="button"
              onClick={() => setFolderOpen(true)}
              className="flex items-center gap-1.5 rounded-full border border-app-border px-3.5 py-2 text-xs text-app-text"
            >
              <FolderPlus className="h-3.5 w-3.5" /> New folder
            </button>
          </>
        }
      />

      {state.settings.seededDemo && (
        <p className="mb-4 rounded-xl border border-app-border bg-app-surface px-3 py-2 text-[11px] text-app-muted">
          This vault is demo content so the dashboard has something real to show.{" "}
          <Link href="/profile" className="text-app-accent underline">Reset or clear it in Settings</Link>.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-[15rem_1fr]">
        <aside className="surface-card rounded-2xl p-2">
          <button
            type="button"
            onClick={() => setSelectedFolder(null)}
            className={cn(
              "flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm",
              selectedFolder === null ? "bg-app-accentSoft text-app-text" : "text-app-muted hover:bg-app-elevated",
            )}
          >
            <span className="flex items-center gap-2"><ListMusic className="h-4 w-4" /> All items</span>
            <span className="font-mono text-[11px]">{state.media.length}</span>
          </button>
          <ul className="mt-1 space-y-0.5">
            {tree.map(({ folder, depth }) => {
              const count = folderMedia(state.folders, state.media, folder.id).length;
              const active = selectedFolder === folder.id;
              return (
                <li key={folder.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedFolder(folder.id)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-xl py-1.5 pr-2 text-left text-sm",
                      active ? "bg-app-accentSoft text-app-text" : "text-app-muted hover:bg-app-elevated",
                    )}
                    style={{ paddingLeft: `${0.5 + depth * 0.75}rem` }}
                  >
                    <span aria-hidden>{folder.iconEmoji}</span>
                    <span className="min-w-0 flex-1 truncate">{folder.name}</span>
                    {folder.isPinned && <Pin className="h-3 w-3 text-app-accent" />}
                    <span className="font-mono text-[10px]">{count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {tree.length === 0 && <p className="px-3 py-4 text-xs text-app-muted">No folders yet.</p>}
        </aside>

        <section className="min-w-0">
          <div className="surface-card rounded-2xl p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="eyebrow">{activeFolder ? folderPath(state.folders, activeFolder.id) : "Everything"}</p>
                <h2 className="truncate text-base font-semibold">
                  {activeFolder ? `${activeFolder.iconEmoji} ${activeFolder.name}` : "All saved items"}
                  <span className="ml-2 font-mono text-[11px] text-app-muted">{filtered.length}</span>
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={loopFolder}
                  className="flex items-center gap-1.5 rounded-full border border-app-border px-2.5 py-1.5 text-[11px] text-app-text"
                >
                  <Repeat className="h-3.5 w-3.5" /> Loop folder
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQueueMode((value) => !value);
                    setSelected([]);
                  }}
                  className={cn(
                    "rounded-full border px-2.5 py-1.5 text-[11px]",
                    queueMode ? "border-app-accentLine bg-app-accentSoft text-app-accent" : "border-app-border text-app-text",
                  )}
                >
                  {queueMode ? "Cancel queue" : "Build queue"}
                </button>
                {activeFolder && (
                  <>
                    <button
                      type="button"
                      onClick={() => updateFolder(activeFolder.id, { isPinned: !activeFolder.isPinned })}
                      aria-label={activeFolder.isPinned ? "Unpin folder" : "Pin folder"}
                      className="grid h-8 w-8 place-items-center rounded-full border border-app-border text-app-muted hover:text-app-text"
                    >
                      <Pin className={cn("h-3.5 w-3.5", activeFolder.isPinned && "text-app-accent")} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(activeFolder.id)}
                      aria-label="Delete folder"
                      className="grid h-8 w-8 place-items-center rounded-full border border-app-border text-app-muted hover:text-red-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>

            {confirmDelete && (
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] text-red-500">
                Deleting the folder keeps its videos (moved to Unfiled) but removes its blocks.
                <span className="flex gap-2">
                  <button type="button" className="rounded-full bg-red-500/15 px-2.5 py-1" onClick={() => { deleteFolder(confirmDelete); setConfirmDelete(null); setSelectedFolder(null); }}>
                    Delete
                  </button>
                  <button type="button" className="rounded-full border border-red-500/30 px-2.5 py-1" onClick={() => setConfirmDelete(null)}>Cancel</button>
                </span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-1.5">
              {([ALL, "growth", "neutral", "junk"] as const).map((value) => (
                <FilterChip key={value} active={intent === value} onClick={() => setIntent(value)}>
                  {value === ALL ? "All intent" : value[0].toUpperCase() + value.slice(1)}
                </FilterChip>
              ))}
              <span className="mx-1 h-6 w-px bg-app-border" aria-hidden />
              <FilterChip active={format === ALL} onClick={() => setFormat(ALL)}>All formats</FilterChip>
              {FORMAT_TAGS.map((tag) => (
                <FilterChip key={tag} active={format === tag} onClick={() => setFormat(tag)}>{tag}</FilterChip>
              ))}
              <span className="mx-1 h-6 w-px bg-app-border" aria-hidden />
              <FilterChip active={status === ALL} onClick={() => setStatus(ALL)}>Any status</FilterChip>
              {MEDIA_STATUSES.map((value) => (
                <FilterChip key={value} active={status === value} onClick={() => setStatus(value)}>{value}</FilterChip>
              ))}
            </div>
          </div>

          <div className="surface-card mt-3 rounded-2xl px-3 py-1">
            {filtered.length === 0 ? (
              <div className="p-3">
                <EmptyState
                  title={state.media.length === 0 ? "Your vault is empty" : "Nothing matches these filters"}
                  description={state.media.length === 0 ? "Paste a YouTube link — the app stores only the id, so your notes and ordering stay yours." : "Loosen a filter or add an item to this folder."}
                  action={
                    <button type="button" onClick={() => setAddOpen(true)} className="rounded-full bg-app-accent px-3 py-1.5 text-xs font-medium text-app-accentInk">
                      Add a video
                    </button>
                  }
                />
              </div>
            ) : (
              <ul className="divide-y divide-app-border">
                {filtered.map((item) => (
                  <li key={item.id}>
                    <MediaRow
                      media={item}
                      lock={locks[item.id]}
                      selected={selected.includes(item.id)}
                      onToggleSelected={queueMode ? toggleSelected : undefined}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {activeFolder && activeFolder.parentId && (
            <p className="mt-2 flex items-center gap-1 text-[11px] text-app-muted">
              <ChevronRight className="h-3 w-3" /> {folderPath(state.folders, activeFolder.parentId)}
            </p>
          )}
        </section>
      </div>

      {queueMode && (
        <div className="fixed inset-x-3 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 rounded-2xl border border-app-accentLine bg-app-elevated p-2 shadow-xl md:inset-x-auto md:bottom-6 md:right-6 md:w-80">
          <span className="flex-1 pl-1 text-xs">
            <strong className="font-mono">{selected.length}</strong> selected
            <span className="ml-1 text-app-muted">from any folder</span>
          </span>
          <button type="button" onClick={playQueue} className="flex items-center gap-1 rounded-full bg-app-accent px-3 py-1.5 text-[11px] font-medium text-app-accentInk">
            <Play className="h-3 w-3" fill="currentColor" /> Play queue
          </button>
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setScheduleOpen(true)}
          className="rounded-full border border-app-border px-3 py-1.5 text-[11px] text-app-text"
        >
          Schedule a block
        </button>
        <span className="text-[11px] text-app-muted">
          Locked items show a countdown instead of playing early.
        </span>
      </div>

      <AddMediaDialog key={activeFolder?.id ?? "root"} open={addOpen} onOpenChange={setAddOpen} defaultFolderId={activeFolder?.id ?? null} />
      <FolderDialog open={folderOpen} onOpenChange={setFolderOpen} parentId={activeFolder?.id ?? null} />
      <ScheduleDialog
        key={`${activeFolder?.id ?? "none"}-${scheduleOpen ? "open" : "closed"}`}
        open={scheduleOpen}
        onOpenChange={setScheduleOpen}
        initialTargetType={activeFolder ? "playlist" : undefined}
        initialTargetId={activeFolder?.id}
        initialTitle={activeFolder?.name}
      />
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full border px-2.5 py-1 text-[11px]",
        active ? "border-app-accentLine bg-app-accentSoft text-app-accent" : "border-app-border text-app-muted hover:text-app-text",
      )}
    >
      {children}
    </button>
  );
}
