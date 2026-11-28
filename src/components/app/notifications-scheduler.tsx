"use client";

import { useEffect } from "react";
import { useAppState } from "@/hooks/use-app-state";
import { markNotified } from "@/lib/store/actions";
import { occurrencesInRange } from "@/lib/schedule";
import { formatTime } from "@/lib/format";
import { appPath } from "@/lib/app-paths";

async function showNotification(title: string, body: string, icon: string | null) {
  const options: NotificationOptions = {
    body,
    icon: icon ?? appPath("/icon-192.png"),
    badge: icon ?? appPath("/icon-192.png"),
    tag: `deliberate-${title}`,
  };
  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, options);
        return;
      }
    }
    new Notification(title, options);
  } catch {
    /* notifications are optional */
  }
}

/**
 * Foreground reminder loop: every 30 seconds, find blocks whose reminder moment
 * just arrived and fire one browser notification per occurrence.
 */
export function NotificationsScheduler() {
  const state = useAppState();
  const enabled = state.settings.notificationsEnabled;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    if (!("Notification" in window) || Notification.permission !== "granted") return;

    const tick = () => {
      const now = new Date();
      const upcoming = occurrencesInRange(state.blocks, now, new Date(now.getTime() + 2 * 86_400_000));
      const due = upcoming.filter((occurrence) => {
        const lead = (occurrence.block.notifyMinutesBefore ?? 5) * 60_000;
        const fireAt = occurrence.start.getTime() - lead;
        const delta = now.getTime() - fireAt;
        return delta >= 0 && delta < 35_000;
      });
      const notified = new Set(state.settings.notifiedKeys);
      const fresh = due.filter((occurrence) => !notified.has(`${occurrence.block.id}:${occurrence.dateKey}`));
      if (fresh.length === 0) return;
      for (const occurrence of fresh) {
        void showNotification(
          `${occurrence.block.title} · ${formatTime(occurrence.block.startTime)}`,
          occurrence.block.focusObjective || "Scheduled focus block is about to start.",
          state.theme.customIconDataUrl,
        );
      }
      markNotified(fresh.map((occurrence) => `${occurrence.block.id}:${occurrence.dateKey}`));
    };

    tick();
    const timer = setInterval(tick, 30_000);
    return () => clearInterval(timer);
  }, [
    enabled,
    state.blocks,
    state.settings.notifiedKeys,
    state.theme.customIconDataUrl,
  ]);

  return null;
}
