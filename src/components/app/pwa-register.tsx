"use client";

import { useEffect, useState } from "react";
import { appPath } from "@/lib/app-paths";

type DeferredPrompt = {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: DeferredPrompt | null = null;

/** Registers the service worker (so the app installs and loads offline). */
export function PwaRegister() {
  const [installable, setInstallable] = useState(false);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      deferredPrompt = event as unknown as DeferredPrompt;
      setInstallable(true);
    };
    const onInstalled = () => {
      deferredPrompt = null;
      setInstallable(false);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    const host = window.location.hostname;
    const editorPreview = host.endsWith("live-preview.enter.pro") || host.includes(".preview.");
    if ("serviceWorker" in navigator && !editorPreview) {
      const register = () => {
        navigator.serviceWorker.register(appPath("/sw.js"), { scope: appPath("/") }).catch(() => {
          /* offline support is a bonus, never a blocker */
        });
      };
      if (document.readyState === "complete") register();
      else window.addEventListener("load", register, { once: true });
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    (window as unknown as { __deliberateInstallable?: boolean }).__deliberateInstallable = installable;
  }, [installable]);

  return null;
}

/** Called from Settings; returns "unavailable" when the browser has not offered a prompt. */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  if (!deferredPrompt) return "unavailable";
  await deferredPrompt.prompt();
  const choice = await deferredPrompt.userChoice;
  deferredPrompt = null;
  return choice.outcome;
}
