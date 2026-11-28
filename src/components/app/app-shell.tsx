"use client";

import { useEffect, type ReactNode } from "react";
import { PlayerProvider } from "@/components/app/player/player-provider";
import { PlayerSurface } from "@/components/app/player/player-surface";
import { PlaybackGateProvider } from "@/components/app/playback-gate";
import { BottomNav, SideNav, TopBar } from "@/components/app/nav";
import { NotificationsScheduler } from "@/components/app/notifications-scheduler";
import { PwaRegister } from "@/components/app/pwa-register";
import { hydrateStore } from "@/lib/store/app-store";

export function AppShell({ children }: { children: ReactNode }) {
  useEffect(() => {
    hydrateStore();
  }, []);

  return (
    <PlayerProvider>
      <PlaybackGateProvider>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-md focus:bg-app-elevated focus:px-4 focus:py-2 focus:text-sm"
        >
          Skip to main content
        </a>
        <div className="flex min-h-screen w-full">
          <SideNav />
          <div className="flex min-w-0 flex-1 flex-col">
            <TopBar />
            <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 pb-52 pt-4 md:px-8 md:pb-36 md:pt-8">
              {children}
            </main>
          </div>
        </div>
        <BottomNav />
        <PlayerSurface />
        <NotificationsScheduler />
        <PwaRegister />
      </PlaybackGateProvider>
    </PlayerProvider>
  );
}
