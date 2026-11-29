"use client";

import { useEffect, useState } from "react";
import { Radio, UserPlus, WifiOff } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { useMediaLocks, MediaRow, PageHeader, EmptyState } from "@/components/app/ui-kit";
import { AddMediaDialog, ChannelDialog } from "@/components/app/dialogs/media-dialogs";
import { deleteChannel, updateChannel, addMedia } from "@/lib/store/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { parseYoutubeInput } from "@/lib/youtube";
import { toast } from "sonner";

type FeedState =
  | { state: "idle" }
  | { state: "loading" }
  | { state: "ok"; entries: Array<{ id: string; title: string }> }
  | { state: "error"; message: string };

export function ChannelsView() {
  const state = useAppState();
  const locks = useMediaLocks();
  const [addOpen, setAddOpen] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [quickLink, setQuickLink] = useState("");
  const [feed, setFeed] = useState<FeedState>({ state: "idle" });
  const [addVideoOpen, setAddVideoOpen] = useState(false);

  const active = state.channels.find((channel) => channel.id === activeId) ?? null;

  useEffect(() => {
    if (!active) return;
    setNote(active.customBio);
    setQuickLink("");
    setFeed({ state: "idle" });
    const match = /\/channel\/(UC[\w-]+)/.exec(active.channelUrl);
    const channelId = match?.[1] ?? (/^UC[\w-]+$/.test(active.handle) ? active.handle : null);
    if (!channelId) {
      setFeed({ state: "error", message: "No channel id on file — add videos with quick-add below." });
      return;
    }
    const controller = new AbortController();
    setFeed({ state: "loading" });
    fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Feed answered ${response.status}`);
        return response.text();
      })
      .then((text) => {
        const xml = new DOMParser().parseFromString(text, "text/xml");
        const entries = Array.from(xml.querySelectorAll("entry"))
          .map((entry) => ({
            id: entry.querySelector("yt\\:videoId, videoId")?.textContent ?? "",
            title: entry.querySelector("title")?.textContent ?? "",
          }))
          .filter((entry) => entry.id);
        if (entries.length === 0) throw new Error("The feed returned no videos.");
        setFeed({ state: "ok", entries: entries.slice(0, 8) });
      })
      .catch((error: Error) => {
        if (controller.signal.aborted) return;
        setFeed({
          state: "error",
          message: `The public channel feed is blocked in browsers (${error.message}). Quick-add still works.`,
        });
      });
    return () => controller.abort();
  }, [active]);

  const channelVideos = active
    ? state.media.filter(
        (item) =>
          active.pinnedVideoIds.includes(item.id) ||
          item.channelTitle.toLowerCase() === active.name.toLowerCase(),
      )
    : [];

  return (
    <div>
      <PageHeader
        eyebrow="Curated catalog"
        title="Channels"
        description="Only the creators you chose, with your own notes. No home feed, no recommendations, no comments."
        actions={
          <button type="button" onClick={() => setAddOpen(true)} className="flex items-center gap-1.5 rounded-full bg-app-accent px-3.5 py-2 text-xs font-medium text-app-accentInk">
            <UserPlus className="h-3.5 w-3.5" /> Add channel
          </button>
        }
      />

      {state.channels.length === 0 ? (
        <EmptyState
          title="No channels curated yet"
          description="Paste a channel link or @handle. The app never fetches a feed unless you open a channel, and it never auto-plays."
          action={<Button onClick={() => setAddOpen(true)}>Add your first channel</Button>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.channels.map((channel) => (
            <li key={channel.id}>
              <button
                type="button"
                onClick={() => setActiveId(channel.id)}
                className="surface-card h-full w-full rounded-2xl p-4 text-left transition-colors hover:border-app-accentLine"
              >
                <div className="flex items-center gap-3">
                  {channel.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={channel.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-app-accentSoft text-sm font-semibold text-app-accent">
                      {channel.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{channel.name}</p>
                    <p className="truncate text-[11px] text-app-muted">{channel.handle || channel.channelUrl}</p>
                  </div>
                  <Radio className="ml-auto h-4 w-4 text-app-muted" />
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-app-muted">
                  {channel.customBio || "No note yet."}
                </p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {channel.tags.map((tag) => (
                    <span key={tag} className="rounded-full border border-app-border px-2 py-0.5 text-[10px] text-app-muted">
                      #{tag}
                    </span>
                  ))}
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={Boolean(active)} onOpenChange={(open) => !open && setActiveId(null)}>
        <DialogContent className="surface-card max-h-[90vh] max-w-lg overflow-y-auto border-app-border bg-app-surface text-app-text app-scroll">
          {active && (
            <>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-app-accentSoft text-sm font-semibold text-app-accent">
                  {active.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <DialogTitle className="truncate text-base font-semibold">{active.name}</DialogTitle>
                  <DialogDescription className="truncate text-xs text-app-muted">
                    {active.handle || active.channelUrl}
                  </DialogDescription>
                </div>
                <a
                  href={active.channelUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full border border-app-border px-2.5 py-1 text-[11px] text-app-muted hover:text-app-text"
                >
                  Open on YouTube
                </a>
              </div>

              <div className="mt-3">
                <p className="eyebrow">Your note</p>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-app-border bg-app-bg px-2.5 py-2 text-sm text-app-text outline-none"
                />
                <div className="mt-1 flex justify-between">
                  <span className="text-[11px] text-app-muted">{active.tags.join(" · ") || "No tags"}</span>
                  <button
                    type="button"
                    onClick={() => {
                      updateChannel(active.id, { customBio: note, lastVisitedAt: new Date().toISOString() });
                      toast.success("Note saved.");
                    }}
                    className="rounded-full bg-app-accent px-3 py-1 text-[11px] font-medium text-app-accentInk"
                  >
                    Save note
                  </button>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <p className="eyebrow">Saved from this channel</p>
                  <button type="button" onClick={() => setAddVideoOpen(true)} className="text-[11px] text-app-accent">
                    + Add video
                  </button>
                </div>
                {channelVideos.length === 0 ? (
                  <p className="mt-2 rounded-xl border border-dashed border-app-border p-3 text-xs text-app-muted">
                    Nothing saved yet. Quick-add a link — it keeps the channel&rsquo;s default intent.
                  </p>
                ) : (
                  <ul className="mt-1 divide-y divide-app-border">
                    {channelVideos.map((item) => (
                      <li key={item.id}>
                        <MediaRow media={item} lock={locks[item.id]} showFolder={false} />
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-3 rounded-xl border border-app-border bg-app-bg p-3">
                <p className="eyebrow flex items-center gap-1.5">
                  <WifiOff className="h-3 w-3" /> Public channel feed
                </p>
                {feed.state === "loading" && <p className="mt-1 text-xs text-app-muted">Trying the Atom feed…</p>}
                {feed.state === "error" && <p className="mt-1 text-xs leading-relaxed text-app-muted">{feed.message}</p>}
                {feed.state === "ok" && (
                  <ul className="mt-1 space-y-1">
                    {feed.entries.map((entry) => (
                      <li key={entry.id} className="flex items-center gap-2 text-xs">
                        <span className="min-w-0 flex-1 truncate">{entry.title}</span>
                        <button
                          type="button"
                          onClick={() => {
                            addMedia({
                              youtubeId: entry.id,
                              title: entry.title,
                              channelTitle: active.name,
                              intent: active.defaultIntent,
                            });
                            updateChannel(active.id, { pinnedVideoIds: [...active.pinnedVideoIds, entry.id] });
                            toast.success("Saved from the feed.");
                          }}
                          className="rounded-full border border-app-border px-2 py-0.5 text-[10px] text-app-accent"
                        >
                          Save
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {feed.state === "idle" && <p className="mt-1 text-xs text-app-muted">No feed read yet.</p>}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input
                  value={quickLink}
                  onChange={(event) => setQuickLink(event.target.value)}
                  placeholder="Paste one video link"
                  className="min-w-0 flex-1 rounded-lg border border-app-border bg-app-bg px-2.5 py-2 text-xs text-app-text outline-none"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    const parsed = parseYoutubeInput(quickLink);
                    if (parsed.kind === "shorts") {
                      toast.error("Shorts are deliberately refused in this app.");
                      return;
                    }
                    if (parsed.kind !== "video") {
                      toast.error(parsed.kind === "invalid" ? parsed.reason : "Paste a single video link here.");
                      return;
                    }
                    const id = addMedia({
                      youtubeId: parsed.youtubeId,
                      channelTitle: active.name,
                      intent: active.defaultIntent,
                    });
                    updateChannel(active.id, { pinnedVideoIds: [...active.pinnedVideoIds, id] });
                    setQuickLink("");
                    toast.success("Saved. Add a title from the library when you have one.");
                  }}
                >
                  Quick add
                </Button>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-app-border pt-2">
                <span className="text-[11px] text-app-muted">Intent default: {active.defaultIntent}</span>
                <button
                  type="button"
                  onClick={() => {
                    deleteChannel(active.id);
                    setActiveId(null);
                    toast.success("Channel removed from the catalog.");
                  }}
                  className="text-[11px] text-red-500"
                >
                  Remove channel
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ChannelDialog open={addOpen} onOpenChange={setAddOpen} />
      <AddMediaDialog open={addVideoOpen} onOpenChange={setAddVideoOpen} />
    </div>
  );
}
