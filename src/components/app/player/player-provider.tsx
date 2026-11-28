"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { MediaItem, ScheduleBlock } from "@/types/schema";
import { INTENT_LABELS } from "@/types/schema";
import { useAppState } from "@/hooks/use-app-state";
import { completeBlock, recordWatchMinute, setSession, startPlayback } from "@/lib/store/actions";
import { dateKey } from "@/lib/format";
import { blockMinutes } from "@/lib/schedule";
import { toast } from "sonner";

const YT_API_SRC = "https://www.youtube.com/iframe_api";

type YtPlayer = {
  loadVideoById: (id: string, startSeconds?: number) => void;
  loadPlaylist: (options: { list: string; listType?: string; index?: number }) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  getPlayerState: () => number;
  setPlaybackRate: (rate: number) => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
};

type YtApi = {
  Player: new (element: HTMLElement, options: Record<string, unknown>) => YtPlayer;
};

type YtScope = Window & {
  YT?: YtApi;
  onYouTubeIframeAPIReady?: () => void;
};

let apiPromise: Promise<YtApi> | null = null;

function loadYouTubeApi(): Promise<YtApi> {
  if (typeof window === "undefined") return Promise.reject(new Error("Not in a browser."));
  const scope = window as unknown as YtScope;
  if (scope.YT?.Player) return Promise.resolve(scope.YT);
  if (!apiPromise) {
    apiPromise = new Promise((resolve, reject) => {
      const fail = (message: string) => reject(new Error(message));
      const timer = setTimeout(
        () => fail("The YouTube player did not load. It may be blocked in this context."),
        12_000,
      );
      scope.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        if (scope.YT) resolve(scope.YT);
        else fail("The YouTube player reported ready without an API.");
      };
      if (!document.getElementById("yt-iframe-api")) {
        const script = document.createElement("script");
        script.id = "yt-iframe-api";
        script.src = YT_API_SRC;
        script.async = true;
        script.onerror = () => {
          clearTimeout(timer);
          fail("The YouTube player script could not be loaded.");
        };
        document.head.appendChild(script);
      }
    });
  }
  return apiPromise;
}

export type AudioStatus = { state: "idle" | "loading" | "ready" | "error"; message: string | null };

export type ActiveBlock = {
  block: ScheduleBlock;
  occurrenceKey: string;
  requiredMinutes: number;
  onSchedule: boolean;
};

type PlayOptions = {
  queue?: MediaItem[];
  label?: string;
  block?: ActiveBlock;
};

type PlayerContextValue = {
  current: MediaItem | null;
  queue: MediaItem[];
  queueLabel: string;
  isPlaying: boolean;
  screenOff: boolean;
  audioStatus: AudioStatus;
  playerError: string | null;
  progress: number;
  duration: number;
  sessionMinutes: number;
  activeBlock: ActiveBlock | null;
  expanded: boolean;
  setExpanded: (value: boolean) => void;
  sleepEndsAt: number | null;
  play: (media: MediaItem, options?: PlayOptions) => void;
  toggle: () => void;
  next: () => void;
  previous: () => void;
  stop: () => void;
  seekTo: (seconds: number) => void;
  setScreenOff: (value: boolean) => void;
  setSpeed: (speed: number) => void;
  setSleepTimer: (minutes: number | null) => void;
  attachHost: (element: HTMLDivElement | null) => void;
  celebration: { blockId: string; title: string } | null;
  dismissCelebration: () => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function usePlayer(): PlayerContextValue {
  const context = useContext(PlayerContext);
  if (!context) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return context;
}

export function PlayerProvider({ children }: { children: ReactNode }) {
  const state = useAppState();
  const [queueIds, setQueueIds] = useState<string[]>([]);
  const [queueLabel, setQueueLabel] = useState("");
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [screenOff, setScreenOffState] = useState(false);
  const [audioStatus, setAudioStatus] = useState<AudioStatus>({ state: "idle", message: null });
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [activeBlock, setActiveBlock] = useState<ActiveBlock | null>(null);
  const [sessionMinutes, setSessionMinutes] = useState(0);
  const [expanded, setExpanded] = useState(false);
  const [sleepEndsAt, setSleepEndsAt] = useState<number | null>(null);
  const [celebration, setCelebration] = useState<{ blockId: string; title: string } | null>(null);

  const media = state.media;
  const current = useMemo(() => media.find((item) => item.id === currentId) ?? null, [media, currentId]);
  const queue = useMemo(
    () => queueIds.map((id) => media.find((item) => item.id === id)).filter((item): item is MediaItem => Boolean(item)),
    [queueIds, media],
  );

  const playerRef = useRef<YtPlayer | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [hostElement, setHostElement] = useState<HTMLDivElement | null>(null);
  const [apiReady, setApiReady] = useState(false);
  const watchedSeconds = useRef(0);
  const resumeAt = useRef(0);
  const onScheduleMinutes = useRef(0);
  const completedBlocks = useRef<Set<string>>(new Set());
  const screenOffRef = useRef(false);
  const playingRef = useRef(false);
  const queueRef = useRef<MediaItem[]>([]);
  const currentRef = useRef<MediaItem | null>(null);
  const activeBlockRef = useRef<ActiveBlock | null>(null);
  const prefsRef = useRef(state.player);

  queueRef.current = queue;
  currentRef.current = current;
  activeBlockRef.current = activeBlock;
  prefsRef.current = state.player;

  const attachHost = useCallback((element: HTMLDivElement | null) => {
    hostRef.current = element;
    setHostElement(element);
  }, []);

  const nextRef = useRef<() => void>(() => undefined);
  const advanceRef = useRef<() => void>(() => undefined);

  /* ------------------------- YouTube IFrame lifecycle ------------------------ */

  useEffect(() => {
    if (!hostElement) return;
    let cancelled = false;
    loadYouTubeApi()
      .then((YT) => {
        if (cancelled || !hostElement) return;
        playerRef.current = new YT.Player(hostElement, {
          width: "100%",
          height: "100%",
          playerVars: {
            rel: 0,
            modestbranding: 1,
            iv_load_policy: 3,
            playsinline: 1,
            controls: 0,
            disablekb: 1,
            fs: 0,
          },
          events: {
            onReady: () => setApiReady(true),
            onStateChange: (event: { data: number }) => {
              const playing = event.data === 1;
              playingRef.current = playing;
              setIsPlaying(playing);
              if (event.data === 0) {
                const item = currentRef.current;
                if (!item) return;
                if (prefsRef.current.loopSingle) {
                  try {
                    playerRef.current?.seekTo(0);
                    playerRef.current?.playVideo();
                  } catch {
                    /* ignore */
                  }
                  return;
                }
                advanceRef.current();
              }
            },
            onError: () =>
              setPlayerError(
                "This video cannot be embedded (private, deleted or region-locked). Try another item.",
              ),
          },
        });
      })
      .catch((error: Error) => setPlayerError(error.message));
    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
      setApiReady(false);
    };
  }, [hostElement]);

  // Load the selected item whenever it changes or when returning from audio mode.
  useEffect(() => {
    if (!apiReady || screenOff || !current) return;
    const player = playerRef.current;
    if (!player?.loadVideoById) return;
    setPlayerError(null);
    try {
      if (current.type === "playlist") {
        player.loadPlaylist({ list: current.youtubeId, listType: "playlist", index: 0 });
      } else {
        player.loadVideoById(current.youtubeId, resumeAt.current ?? 0);
      }
      player.setPlaybackRate?.(prefsRef.current.speed);
      player.setVolume?.(Math.round(prefsRef.current.volume * 100));
      resumeAt.current = 0;
    } catch {
      setPlayerError("Playback could not start in this browser.");
    }
  }, [current, apiReady, screenOff]);

  const advance = useCallback(() => {
    const items = queueRef.current;
    if (items.length === 0) return;
    const item = currentRef.current;
    const index = item ? items.findIndex((entry) => entry.id === item.id) : -1;
    if (prefsRef.current.shuffle && items.length > 1) {
      const candidates = items.filter((entry) => entry.id !== item?.id);
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      if (picked) {
        setCurrentId(picked.id);
        void picked;
      }
      return;
    }
    const nextItem = items[index + 1];
    if (nextItem) {
      setCurrentId(nextItem.id);
      return;
    }
    if (prefsRef.current.loopQueue) {
      setCurrentId(items[0].id);
      return;
    }
    setIsPlaying(false);
    playerRef.current?.pauseVideo?.();
  }, []);

  advanceRef.current = advance;

  const previous = useCallback(() => {
    const items = queueRef.current;
    const item = currentRef.current;
    const index = item ? items.findIndex((entry) => entry.id === item.id) : -1;
    const candidate = index > 0 ? items[index - 1] : items[items.length - 1];
    if (candidate) setCurrentId(candidate.id);
  }, []);

  const next = useCallback(() => advance(), [advance]);
  nextRef.current = next;

  /* ------------------------------- audio mode ------------------------------- */

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }, []);

  const startAudio = useCallback(
    async (mediaItem: MediaItem, startAt: number) => {
      if (mediaItem.type === "playlist") {
        setAudioStatus({
          state: "error",
          message: "Screen-off audio is for single videos. Playlists keep the screen on.",
        });
        return;
      }
      setAudioStatus({ state: "loading", message: "Finding a live audio instance…" });
      stopAudio();
      const endpoints = state.settings.audioEndpoints.filter(Boolean);
      let lastMessage = "No audio endpoint answered.";
      for (const base of endpoints) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        try {
          const response = await fetch(`${base.replace(/\/+$/, "")}/streams/${mediaItem.youtubeId}`, {
            signal: controller.signal,
          });
          clearTimeout(timer);
          if (!response.ok) throw new Error(`${new URL(base).hostname} answered ${response.status}`);
          const payload = await response.json();
          const streams: Array<{ bitrate?: number; url?: string }> = Array.isArray(payload?.audioStreams)
            ? [...payload.audioStreams].sort(
                (a: { bitrate?: number }, b: { bitrate?: number }) => (b.bitrate ?? 0) - (a.bitrate ?? 0),
              )
            : [];
          const url = streams.find((stream) => typeof stream?.url === "string")?.url;
          if (!url) throw new Error(`${new URL(base).hostname} returned no audio stream`);
          const audio = audioRef.current;
          if (!audio) throw new Error("Audio element unavailable.");
          audio.src = url;
          audio.currentTime = startAt > 0 ? startAt : 0;
          await audio.play();
          setAudioStatus({
            state: "ready",
            message: `Audio via ${new URL(base).hostname} — keep the screen off.`,
          });
          return;
        } catch (error) {
          clearTimeout(timer);
          lastMessage = error instanceof Error ? error.message : String(error);
        }
      }
      setAudioStatus({
        state: "error",
        message: `No public audio instance responded (${lastMessage}). Video mode still works.`,
      });
    },
    [state.settings.audioEndpoints, stopAudio],
  );

  const setScreenOff = useCallback(
    (value: boolean) => {
      if (value === screenOffRef.current) return;
      if (value) {
        if (!currentRef.current) return;
        const player = playerRef.current;
        resumeAt.current = player?.getCurrentTime?.() ?? 0;
        player?.pauseVideo?.();
        screenOffRef.current = true;
        setScreenOffState(true);
        setSession({ screenOff: true });
        void startAudio(currentRef.current, resumeAt.current);
      } else {
        const audio = audioRef.current;
        if (audio && Number.isFinite(audio.currentTime)) resumeAt.current = audio.currentTime;
        stopAudio();
        setAudioStatus({ state: "idle", message: null });
        screenOffRef.current = false;
        setScreenOffState(false);
        setSession({ screenOff: false });
      }
    },
    [startAudio, stopAudio],
  );

  /* ------------------------------ play controls ----------------------------- */

  const play = useCallback(
    (mediaItem: MediaItem, options?: PlayOptions) => {
      const items = options?.queue?.length ? options.queue : [mediaItem];
      setQueueIds(items.map((item) => item.id));
      setQueueLabel(options?.label ?? "");
      setCurrentId(mediaItem.id);
      setActiveBlock(options?.block ?? null);
      onScheduleMinutes.current = 0;
      setSessionMinutes(0);
      watchedSeconds.current = 0;
      resumeAt.current = 0;
      setProgress(0);
      startPlayback(mediaItem.id);
      setSession({
        queue: items.map((item) => item.id),
        queueLabel: options?.label ?? "",
        currentMediaId: mediaItem.id,
      });
      if (screenOffRef.current) void startAudio(mediaItem, 0);
    },
    [startAudio],
  );

  const toggle = useCallback(() => {
    if (screenOffRef.current) {
      const audio = audioRef.current;
      if (!audio?.src) return;
      if (audio.paused) void audio.play();
      else audio.pause();
      return;
    }
    const player = playerRef.current;
    if (!player) return;
    const playerState = player.getPlayerState?.();
    if (playerState === 1) player.pauseVideo?.();
    else player.playVideo?.();
  }, []);

  const stop = useCallback(() => {
    stopAudio();
    playerRef.current?.stopVideo?.();
    setCurrentId(null);
    setQueueIds([]);
    setQueueLabel("");
    setIsPlaying(false);
    setActiveBlock(null);
    setScreenOff(false);
    screenOffRef.current = false;
    setSession({ currentMediaId: null, queue: [], queueLabel: "", screenOff: false });
  }, [stopAudio]);

  const seekTo = useCallback(
    (seconds: number) => {
      if (screenOffRef.current) {
        if (audioRef.current) audioRef.current.currentTime = seconds;
        return;
      }
      playerRef.current?.seekTo?.(seconds, true);
    },
    [],
  );

  const setSpeed = useCallback((speed: number) => {
    playerRef.current?.setPlaybackRate?.(speed);
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, []);

  const setSleepTimer = useCallback((minutes: number | null) => {
    if (minutes === null) {
      setSleepEndsAt(null);
      return;
    }
    setSleepEndsAt(Date.now() + minutes * 60_000);
    toast.success(`Sleep timer set for ${minutes} minutes.`);
  }, []);

  /* -------------------------------- tracking -------------------------------- */

  useEffect(() => {
    const interval = setInterval(() => {
      const audio = audioRef.current;
      const playingNow = screenOffRef.current ? Boolean(audio && !audio.paused) : playingRef.current;
      if (screenOffRef.current && audio) {
        setProgress(audio.currentTime);
        setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      } else if (playerRef.current?.getCurrentTime) {
        setProgress(playerRef.current.getCurrentTime() ?? 0);
        setDuration(playerRef.current.getDuration?.() ?? 0);
      }
      if (!playingNow) return;
      setIsPlaying(true);
      watchedSeconds.current += 1;
      if (watchedSeconds.current >= 60) {
        watchedSeconds.current -= 60;
        const item = currentRef.current;
        if (!item) return;
        const block = activeBlockRef.current;
        recordWatchMinute(item.id, item.intent, Boolean(block));
        setSessionMinutes((minutes) => minutes + 1);
        if (block) {
          onScheduleMinutes.current += 1;
          const key = `${block.block.id}:${block.occurrenceKey}`;
          if (onScheduleMinutes.current >= block.requiredMinutes && !completedBlocks.current.has(key)) {
            completedBlocks.current.add(key);
            const awarded = completeBlock(block.block.id, block.occurrenceKey);
            if (awarded) {
              setCelebration({ blockId: block.block.id, title: block.block.title });
              toast.success("On-schedule merit: +50 XP and +2 discipline.");
            }
          }
        }
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!sleepEndsAt) return;
    const interval = setInterval(() => {
      if (Date.now() < sleepEndsAt) return;
      setSleepEndsAt(null);
      stopAudio();
      playerRef.current?.pauseVideo?.();
      toast.success("Sleep timer ended. Paused for the night.");
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepEndsAt, stopAudio]);

  /* ------------------------------ media session ----------------------------- */

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator)) return;
    if (!current) {
      navigator.mediaSession.metadata = null;
      return;
    }
    navigator.mediaSession.metadata = new MediaMetadata({
      title: current.title,
      artist: `${current.channelTitle} · ${INTENT_LABELS[current.intent]}`,
      album: queueLabel || "Deliberate",
      artwork: [
        { src: current.thumbnailUrl, sizes: "320x180", type: "image/jpeg" },
        { src: current.thumbnailUrl.replace("mqdefault", "hqdefault"), sizes: "480x360", type: "image/jpeg" },
      ],
    });
    const handlers: Array<[MediaSessionAction, MediaSessionActionHandler | null]> = [
      ["play", () => (screenOffRef.current ? void audioRef.current?.play() : playerRef.current?.playVideo?.())],
      ["pause", () => (screenOffRef.current ? audioRef.current?.pause() : playerRef.current?.pauseVideo?.())],
      ["previoustrack", () => previous()],
      ["nexttrack", () => nextRef.current()],
      [
        "seekto",
        (details: MediaSessionActionDetails) => {
          if (typeof details.seekTime === "number") seekTo(details.seekTime);
        },
      ],
    ];
    for (const [action, handler] of handlers) {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        /* unsupported action */
      }
    }
    return () => {
      for (const [action] of handlers) {
        try {
          navigator.mediaSession.setActionHandler(action, null);
        } catch {
          /* ignore */
        }
      }
    };
  }, [current, queueLabel, previous, seekTo]);

  // Keep the player playing state in sync when only audio is running.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => advanceRef.current();
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
    };
  }, []);

  // A deleted item must close the player.
  useEffect(() => {
    if (currentId && !current) {
      setCurrentId(null);
      setIsPlaying(false);
    }
  }, [currentId, current]);

  const value: PlayerContextValue = {
    current,
    queue,
    queueLabel,
    isPlaying,
    screenOff,
    audioStatus,
    playerError,
    progress,
    duration,
    sessionMinutes,
    activeBlock,
    expanded,
    setExpanded,
    sleepEndsAt,
    play,
    toggle,
    next,
    previous,
    stop,
    seekTo,
    setScreenOff,
    setSpeed,
    setSleepTimer,
    attachHost,
    celebration,
    dismissCelebration: () => setCelebration(null),
  };

  return (
    <PlayerContext.Provider value={value}>
      {children}
      <audio ref={audioRef} preload="none" className="hidden" />
    </PlayerContext.Provider>
  );
}

export function requiredMinutesFor(block: ScheduleBlock): number {
  return Math.max(1, Math.ceil(blockMinutes(block) * 0.8));
}

export function blockSession(block: ScheduleBlock): ActiveBlock {
  return {
    block,
    occurrenceKey: dateKey(new Date()),
    requiredMinutes: requiredMinutesFor(block),
    onSchedule: true,
  };
}
