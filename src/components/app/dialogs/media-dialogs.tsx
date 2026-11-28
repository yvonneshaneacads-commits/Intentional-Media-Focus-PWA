"use client";

import { useState } from "react";
import type { MediaItem } from "@/types/schema";
import { FORMAT_TAGS, INTENT_LABELS, type IntentCategory } from "@/types/schema";
import { addBlock, addFolder, addMedia, addChannel, updateMedia } from "@/lib/store/actions";
import { useAppState } from "@/hooks/use-app-state";
import { parseYoutubeInput } from "@/lib/youtube";
import { WEEKDAY_SHORT, dateKey } from "@/lib/format";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";

const inputClass =
  "w-full rounded-lg border border-app-border bg-app-bg px-2.5 py-2 text-sm text-app-text outline-none focus:border-app-accentLine";
const labelClass = "text-[11px] uppercase tracking-wider text-app-muted";

/* -------------------------------- add media ------------------------------- */

export function AddMediaDialog({
  open,
  onOpenChange,
  defaultFolderId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultFolderId?: string | null;
}) {
  const state = useAppState();
  const [link, setLink] = useState("");
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState("");
  const [intent, setIntent] = useState<IntentCategory>("growth");
  const [format, setFormat] = useState<(typeof FORMAT_TAGS)[number]>("Deep Dive");
  const [folderId, setFolderId] = useState<string>(defaultFolderId ?? "");
  const [duration, setDuration] = useState("");

  const reset = () => {
    setLink("");
    setTitle("");
    setChannel("");
    setIntent("growth");
    setFormat("Deep Dive");
    setDuration("");
  };

  const submit = () => {
    const parsed = parseYoutubeInput(link);
    if (parsed.kind === "shorts") {
      toast.error("Shorts are not allowed here.", {
        description: "This vault is deliberately feed-free: paste a full video, playlist or channel link.",
      });
      return;
    }
    if (parsed.kind === "invalid") {
      toast.error(parsed.reason);
      return;
    }
    if (parsed.kind === "channel") {
      toast.message("That is a channel link.", {
        description: "Add channels from the Channels tab so they stay curated — videos and playlists go here.",
      });
      return;
    }
    const seconds = duration.includes(":")
      ? duration.split(":").reduce((total, part) => total * 60 + (Number.parseInt(part, 10) || 0), 0)
      : Number.parseInt(duration, 10) || 0;
    addMedia({
      youtubeId: parsed.youtubeId,
      type: parsed.kind === "playlist" ? "playlist" : "video",
      title: title.trim() || (parsed.kind === "playlist" ? "Saved playlist" : "Untitled video"),
      channelTitle: channel.trim() || "YouTube",
      intent,
      formatTag: format,
      folderId: folderId || null,
      durationSeconds: seconds,
    });
    toast.success("Added to your vault. Nothing suggested, nothing auto-played.");
    reset();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="surface-card max-h-[88vh] max-w-md overflow-y-auto border-app-border bg-app-surface text-app-text app-scroll">
        <DialogTitle className="text-base font-semibold">Add to the vault</DialogTitle>
        <DialogDescription className="text-xs text-app-muted">
          Paste a full YouTube link. Shorts are refused on purpose.
        </DialogDescription>
        <div className="mt-3 space-y-3">
          <label className="block space-y-1">
            <span className={labelClass}>Link</span>
            <input className={inputClass} value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://youtube.com/watch?v=…" />
          </label>
          <label className="block space-y-1">
            <span className={labelClass}>Title (optional)</span>
            <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What is this for?" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className={labelClass}>Channel</span>
              <input className={inputClass} value={channel} onChange={(event) => setChannel(event.target.value)} placeholder="Creator" />
            </label>
            <label className="block space-y-1">
              <span className={labelClass}>Duration (mm:ss)</span>
              <input className={inputClass} value={duration} onChange={(event) => setDuration(event.target.value)} placeholder="18:40" />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className={labelClass}>Intent</span>
              <select className={inputClass} value={intent} onChange={(event) => setIntent(event.target.value as IntentCategory)}>
                {(Object.keys(INTENT_LABELS) as IntentCategory[]).map((key) => (
                  <option key={key} value={key} className="bg-app-surface">
                    {INTENT_LABELS[key]}
                  </option>
                ))}
              </select>
            </label>
            <label className="block space-y-1">
              <span className={labelClass}>Format</span>
              <select className={inputClass} value={format} onChange={(event) => setFormat(event.target.value as (typeof FORMAT_TAGS)[number])}>
                {FORMAT_TAGS.map((tag) => (
                  <option key={tag} value={tag} className="bg-app-surface">
                    {tag}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className={labelClass}>Folder</span>
            <select className={inputClass} value={folderId} onChange={(event) => setFolderId(event.target.value)}>
              <option value="" className="bg-app-surface">Unfiled</option>
              {state.folders.map((folder) => (
                <option key={folder.id} value={folder.id} className="bg-app-surface">
                  {folder.iconEmoji} {folder.name}
                </option>
              ))}
            </select>
          </label>
          <p className="rounded-lg border border-app-border bg-app-bg p-2 text-[11px] text-app-muted">
            Only the video id is stored. Thumbnails load from YouTube&rsquo;s image host; no API key, no feed.
          </p>
          <Button onClick={submit} className="w-full">Save item</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------- save to playlist ---------------------------- */

export function SaveToPlaylistDialog({
  media,
  open,
  onOpenChange,
}: {
  media: MediaItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const state = useAppState();
  const [folderId, setFolderId] = useState(media?.folderId ?? "");
  const [newFolder, setNewFolder] = useState("");

  const save = () => {
    if (!media) return;
    if (newFolder.trim()) {
      const created = addFolder({ name: newFolder.trim() });
      updateMedia(media.id, { folderId: created });
      toast.success(`Moved to ${newFolder.trim()}.`);
      setNewFolder("");
      onOpenChange(false);
      return;
    }
    updateMedia(media.id, { folderId: folderId || null });
    toast.success("Playlist updated.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="surface-card max-w-sm border-app-border bg-app-surface text-app-text">
        <DialogTitle className="text-base font-semibold">Save to playlist</DialogTitle>
        <DialogDescription className="text-xs text-app-muted">{media?.title}</DialogDescription>
        <div className="mt-3 space-y-3">
          <label className="block space-y-1">
            <span className={labelClass}>Playlist</span>
            <select className={inputClass} value={folderId} onChange={(event) => setFolderId(event.target.value)}>
              <option value="" className="bg-app-surface">Unfiled</option>
              {state.folders.map((folder) => (
                <option key={folder.id} value={folder.id} className="bg-app-surface">
                  {folder.iconEmoji} {folder.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className={labelClass}>Or create a new folder</span>
            <input className={inputClass} value={newFolder} onChange={(event) => setNewFolder(event.target.value)} placeholder="Treadmill audio" />
          </label>
          <Button onClick={save} className="w-full">Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------- schedule -------------------------------- */

export function ScheduleDialog({
  open,
  onOpenChange,
  initialTargetType,
  initialTargetId,
  initialTitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTargetType?: "video" | "playlist";
  initialTargetId?: string;
  initialTitle?: string;
}) {
  const state = useAppState();
  const [target, setTarget] = useState(
    initialTargetId ? `${initialTargetType ?? "video"}:${initialTargetId}` : "",
  );
  const [title, setTitle] = useState(initialTitle ?? "");
  const [recurrence, setRecurrence] = useState<"once" | "weekly">("once");
  const [date, setDate] = useState(dateKey(new Date(Date.now() + 86_400_000)));
  const [days, setDays] = useState<number[]>([1, 3, 5]);
  const [startTime, setStartTime] = useState("07:00");
  const [endTime, setEndTime] = useState("07:45");
  const [objective, setObjective] = useState("");
  const [lead, setLead] = useState(5);

  const targets = [
    ...state.media.filter((item) => item.type === "video").map((item) => ({ value: `video:${item.id}`, label: item.title })),
    ...state.folders.map((folder) => ({ value: `playlist:${folder.id}`, label: `${folder.iconEmoji} ${folder.name}` })),
  ];

  const submit = () => {
    const [targetType, targetId] = target.split(":");
    if (!targetId) {
      toast.error("Choose what this block is for.");
      return;
    }
    if (recurrence === "weekly" && days.length === 0) {
      toast.error("Pick at least one weekday.");
      return;
    }
    if (startTime >= endTime) {
      toast.error("End time must be after the start time.");
      return;
    }
    addBlock({
      title: title.trim() || targets.find((entry) => entry.value === target)?.label || "Focus block",
      targetType: targetType as "video" | "playlist",
      targetId,
      recurrence,
      dateISO: date,
      daysOfWeek: days,
      startTime,
      endTime,
      focusObjective: objective,
      notifyMinutesBefore: lead,
    });
    toast.success("Block scheduled. The item is locked outside its window.");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="surface-card max-h-[88vh] max-w-md overflow-y-auto border-app-border bg-app-surface text-app-text app-scroll">
        <DialogTitle className="text-base font-semibold">Schedule a block</DialogTitle>
        <DialogDescription className="text-xs text-app-muted">
          Blocks lock their target until the window opens (10-minute grace).
        </DialogDescription>
        <div className="mt-3 space-y-3">
          <label className="block space-y-1">
            <span className={labelClass}>What</span>
            <select className={inputClass} value={target} onChange={(event) => setTarget(event.target.value)}>
              <option value="" className="bg-app-surface">Choose a video or playlist</option>
              {targets.map((entry) => (
                <option key={entry.value} value={entry.value} className="bg-app-surface">
                  {entry.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-1">
            <span className={labelClass}>Block title</span>
            <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="CS & AI deep work" />
          </label>

          <div className="flex gap-1 rounded-xl border border-app-border p-1">
            {(["once", "weekly"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setRecurrence(mode)}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs ${recurrence === mode ? "bg-app-accentSoft text-app-accent" : "text-app-muted"}`}
              >
                {mode === "once" ? "One-off" : "Weekly routine"}
              </button>
            ))}
          </div>

          {recurrence === "once" ? (
            <label className="block space-y-1">
              <span className={labelClass}>Date</span>
              <input type="date" className={inputClass} value={date} onChange={(event) => setDate(event.target.value)} />
            </label>
          ) : (
            <div className="space-y-1">
              <span className={labelClass}>Days</span>
              <div className="flex gap-1">
                {WEEKDAY_SHORT.map((label, index) => {
                  const active = days.includes(index);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setDays((current) => (active ? current.filter((day) => day !== index) : [...current, index]))}
                      className={`h-8 flex-1 rounded-lg border text-[11px] ${active ? "border-app-accentLine bg-app-accentSoft text-app-accent" : "border-app-border text-app-muted"}`}
                    >
                      {label.slice(0, 2)}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className={labelClass}>Start</span>
              <input type="time" className={inputClass} value={startTime} onChange={(event) => setStartTime(event.target.value)} />
            </label>
            <label className="block space-y-1">
              <span className={labelClass}>End</span>
              <input type="time" className={inputClass} value={endTime} onChange={(event) => setEndTime(event.target.value)} />
            </label>
          </div>
          <label className="block space-y-1">
            <span className={labelClass}>Focus objective</span>
            <input className={inputClass} value={objective} onChange={(event) => setObjective(event.target.value)} placeholder="Finish lecture 3 and take notes" />
          </label>
          <label className="block space-y-1">
            <span className={labelClass}>Remind me</span>
            <select className={inputClass} value={lead} onChange={(event) => setLead(Number(event.target.value))}>
              <option value={0} className="bg-app-surface">At start time</option>
              <option value={5} className="bg-app-surface">5 minutes before</option>
              <option value={15} className="bg-app-surface">15 minutes before</option>
            </select>
          </label>
          <Button onClick={submit} className="w-full">Create block</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------- folders -------------------------------- */

export function FolderDialog({
  open,
  onOpenChange,
  parentId,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parentId?: string | null;
}) {
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🎧");
  const [color, setColor] = useState("#4ade9a");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="surface-card max-w-sm border-app-border bg-app-surface text-app-text">
        <DialogTitle className="text-base font-semibold">New playlist folder</DialogTitle>
        <DialogDescription className="text-xs text-app-muted">Folders nest, so keep names short.</DialogDescription>
        <div className="mt-3 space-y-3">
          <label className="block space-y-1">
            <span className={labelClass}>Name</span>
            <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="CS & AI" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className={labelClass}>Emoji</span>
              <input className={inputClass} value={emoji} maxLength={4} onChange={(event) => setEmoji(event.target.value)} />
            </label>
            <label className="block space-y-1">
              <span className={labelClass}>Accent</span>
              <input type="color" className="h-[38px] w-full rounded-lg border border-app-border bg-app-bg" value={color} onChange={(event) => setColor(event.target.value)} />
            </label>
          </div>
          <Button
            className="w-full"
            onClick={() => {
              if (!name.trim()) {
                toast.error("Give the folder a name.");
                return;
              }
              addFolder({ name: name.trim(), parentId: parentId ?? null, colorHex: color, iconEmoji: emoji });
              setName("");
              onOpenChange(false);
            }}
          >
            Create folder
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------- channel -------------------------------- */

export function ChannelDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [link, setLink] = useState("");
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [tags, setTags] = useState("");
  const [intent, setIntent] = useState<IntentCategory>("growth");

  const submit = () => {
    const parsed = parseYoutubeInput(link);
    if (parsed.kind !== "channel") {
      toast.error(parsed.kind === "shorts" ? "Shorts links are not channels." : "Paste a channel link, @handle or channel id.");
      return;
    }
    addChannel({
      channelUrl: parsed.url,
      handle: parsed.handle ?? "",
      name: name.trim() || parsed.handle || "New channel",
      customBio: bio,
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      defaultIntent: intent,
    });
    toast.success("Channel added. No feed, just your notes.");
    setLink("");
    setName("");
    setBio("");
    setTags("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="surface-card max-w-md border-app-border bg-app-surface text-app-text">
        <DialogTitle className="text-base font-semibold">Curate a channel</DialogTitle>
        <DialogDescription className="text-xs text-app-muted">Only links you paste appear here — never a recommendation feed.</DialogDescription>
        <div className="mt-3 space-y-3">
          <label className="block space-y-1">
            <span className={labelClass}>Channel link or @handle</span>
            <input className={inputClass} value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://youtube.com/@3blue1brown" />
          </label>
          <label className="block space-y-1">
            <span className={labelClass}>Display name</span>
            <input className={inputClass} value={name} onChange={(event) => setName(event.target.value)} placeholder="3Blue1Brown" />
          </label>
          <label className="block space-y-1">
            <span className={labelClass}>Your note</span>
            <textarea className={inputClass} rows={2} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="Why this channel earns a slot" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className={labelClass}>Tags</span>
              <input className={inputClass} value={tags} onChange={(event) => setTags(event.target.value)} placeholder="math, ai" />
            </label>
            <label className="block space-y-1">
              <span className={labelClass}>Default intent</span>
              <select className={inputClass} value={intent} onChange={(event) => setIntent(event.target.value as IntentCategory)}>
                <option value="growth" className="bg-app-surface">Growth</option>
                <option value="neutral" className="bg-app-surface">Neutral</option>
              </select>
            </label>
          </div>
          <Button onClick={submit} className="w-full">Add channel</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
