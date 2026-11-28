"use client";

import type { AppState } from "../../types/schema.ts";
import { demoState, emptyState } from "../storage/defaults.ts";
import { createLocalStorageAdapter, type StorageAdapter } from "../storage/adapter.ts";
import { migrateState } from "../storage/migrations.ts";
import { applyThemeToDocument } from "../theme/apply.ts";
import { toast } from "sonner";

/**
 * One client-side store for the whole app.
 *
 * The server snapshot is a stable empty state so prerendered HTML and the first
 * client render agree; real data (from localStorage or the demo seed) arrives
 * in `hydrateStore()` right after mount.
 */
const SSR_SNAPSHOT: AppState = emptyState();

let state: AppState = SSR_SNAPSHOT;
let hydrated = false;
let adapter: StorageAdapter | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let lastSaveError: string | null = null;
const listeners = new Set<() => void>();

export function getAppSnapshot(): AppState {
  return state;
}

export function getAppServerSnapshot(): AppState {
  return SSR_SNAPSHOT;
}

export function subscribeApp(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(): void {
  if (!adapter) return;
  const result = adapter.save(state);
  if (!result.ok && result.error && result.error !== lastSaveError) {
    lastSaveError = result.error;
    toast.error(result.error);
  } else if (result.ok) {
    lastSaveError = null;
  }
}

function scheduleSave(): void {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    persist();
  }, 180);
}

export function hydrateStore(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  adapter = createLocalStorageAdapter();
  const loaded = adapter.load();
  if (loaded.state) {
    const migrated = migrateState(loaded.state);
    if (migrated.state) {
      state = migrated.state;
    } else {
      state = demoState();
      persist();
    }
  } else {
    state = demoState();
    persist();
  }
  applyThemeToDocument(state.theme);
  emit();
}

export function isAppHydrated(): boolean {
  return hydrated;
}

/** Apply a pure state change, then persist and notify. */
export function updateAppState(updater: (previous: AppState) => AppState): void {
  state = updater(state);
  state = { ...state, updatedAt: new Date().toISOString() };
  applyThemeToDocument(state.theme);
  emit();
  scheduleSave();
}

export function replaceAppState(next: AppState, persistImmediately = true): void {
  state = next;
  applyThemeToDocument(state.theme);
  emit();
  if (persistImmediately) persist();
}

export function clearStoredState(): void {
  adapter?.clear();
}
