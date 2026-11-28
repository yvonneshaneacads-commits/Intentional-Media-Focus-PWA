export type ParsedYoutubeTarget =
  | { kind: "video"; youtubeId: string }
  | { kind: "playlist"; youtubeId: string }
  | { kind: "channel"; handle: string | null; channelId: string | null; url: string }
  | { kind: "shorts"; youtubeId: string }
  | { kind: "invalid"; reason: string };

/**
 * Parses anything a user might paste: watch links, short links, playlist links,
 * channel handles/ids, or a bare id. Shorts are detected explicitly so the UI
 * can refuse them instead of silently accepting a feed-shaped rabbit hole.
 */
export function parseYoutubeInput(input: string): ParsedYoutubeTarget {
  const raw = (input ?? "").trim();
  if (!raw) return { kind: "invalid", reason: "Paste a YouTube video, playlist or channel link." };

  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return { kind: "video", youtubeId: raw };

  const withScheme = /^[a-z]+:\/\//i.test(raw) ? raw : `https://${raw}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return { kind: "invalid", reason: "That does not look like a YouTube link." };
  }

  const host = url.hostname.replace(/^www\.|^m\./, "").toLowerCase();
  if (host !== "youtube.com" && host !== "youtu.be" && host !== "youtube-nocookie.com" && host !== "music.youtube.com") {
    return { kind: "invalid", reason: "Only YouTube links can be added here." };
  }

  const segments = url.pathname.split("/").filter(Boolean);

  if (segments[0] === "shorts") {
    return { kind: "shorts", youtubeId: segments[1] ?? "" };
  }

  if (host === "youtu.be") {
    const id = segments[0];
    return id ? { kind: "video", youtubeId: id } : { kind: "invalid", reason: "This short link has no video id." };
  }

  if (segments[0] === "playlist") {
    const list = url.searchParams.get("list");
    return list ? { kind: "playlist", youtubeId: list } : { kind: "invalid", reason: "This playlist link has no list id." };
  }

  if (segments[0] === "watch" || segments[0] === "embed" || segments[0] === "live" || segments[0] === "v") {
    const id = segments[0] === "watch" ? url.searchParams.get("v") : segments[1];
    return id ? { kind: "video", youtubeId: id } : { kind: "invalid", reason: "This link has no video id." };
  }

  if (segments[0]?.startsWith("@")) {
    return { kind: "channel", handle: segments[0].toLowerCase(), channelId: null, url: `https://www.youtube.com/${segments[0]}` };
  }

  if (segments[0] === "channel" && segments[1]) {
    return { kind: "channel", handle: null, channelId: segments[1], url: `https://www.youtube.com/channel/${segments[1]}` };
  }

  if ((segments[0] === "c" || segments[0] === "user") && segments[1]) {
    return { kind: "channel", handle: segments[1].toLowerCase(), channelId: null, url: `https://www.youtube.com/${segments[0]}/${segments[1]}` };
  }

  if (/^UC[A-Za-z0-9_-]{20,}$/.test(raw)) {
    return { kind: "channel", handle: null, channelId: raw, url: `https://www.youtube.com/channel/${raw}` };
  }

  return { kind: "invalid", reason: "That YouTube link type is not supported yet." };
}

export function thumbnailUrl(youtubeId: string): string {
  return `https://i.ytimg.com/vi/${youtubeId}/mqdefault.jpg`;
}

export function watchUrl(youtubeId: string): string {
  return `https://www.youtube.com/watch?v=${youtubeId}`;
}

/** Accepts `HH:MM:SS`, `MM:SS` or plain seconds. Returns 0 when unknown. */
export function parseDuration(value: string | number | undefined | null): number {
  if (value === undefined || value === null) return 0;
  if (typeof value === "number") return Math.max(0, Math.round(value));
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
  const parts = trimmed.split(":").map((part) => Number.parseInt(part, 10));
  if (parts.some((part) => Number.isNaN(part))) return 0;
  return parts.reduce((total, part) => total * 60 + part, 0);
}
