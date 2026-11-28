"use client";

import { useSyncExternalStore } from "react";
import { getAppServerSnapshot, getAppSnapshot, subscribeApp } from "@/lib/store/app-store";
import type { AppState } from "@/types/schema";

/** Subscribes a component to the whole app state (localStorage-backed). */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribeApp, getAppSnapshot, getAppServerSnapshot);
}
