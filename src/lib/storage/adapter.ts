import type { AppState } from "../../types/schema.ts";

export const STORAGE_KEY = "app_state_v1";

export type LoadResult = { state: AppState | null; error: string | null };

/**
 * Storage seam: the UI and the store only talk to this interface. A future
 * cloud adapter (Supabase row per user, IndexedDB mirror, …) implements the
 * same three methods and is swapped in without touching components.
 */
export interface StorageAdapter {
  readonly kind: "local" | "memory";
  load(): LoadResult;
  save(state: AppState): { ok: boolean; error: string | null };
  clear(): void;
}

function readLocal(): LoadResult {
  if (typeof window === "undefined") return { state: null, error: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { state: null, error: null };
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || typeof parsed !== "object") return { state: null, error: "Saved data could not be read." };
    return { state: parsed, error: null };
  } catch {
    return { state: null, error: "Saved data is damaged. Import a backup or reset the app." };
  }
}

export function createLocalStorageAdapter(): StorageAdapter {
  return {
    kind: "local",
    load: readLocal,
    save(state) {
      if (typeof window === "undefined") return { ok: false, error: "Storage is not available." };
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        return { ok: true, error: null };
      } catch (error) {
        const message = error instanceof Error && /quota/i.test(error.message)
          ? "Storage is full. Remove a custom banner or export a backup, then try again."
          : "Changes could not be saved in this browser.";
        return { ok: false, error: message };
      }
    },
    clear() {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
    },
  };
}

export function createMemoryAdapter(initial: AppState): StorageAdapter {
  let current: AppState | null = initial;
  return {
    kind: "memory",
    load: () => ({ state: current, error: null }),
    save(state) {
      current = state;
      return { ok: true, error: null };
    },
    clear() {
      current = null;
    },
  };
}
