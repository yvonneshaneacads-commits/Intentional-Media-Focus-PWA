"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ImagePlus, LayoutGrid, Palette, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { useAppState } from "@/hooks/use-app-state";
import { useMounted, useNow } from "@/hooks/use-clock";
import { useCharacterSummary } from "@/components/app/character/use-character";
import { LayoutEditor, WIDGET_COMPONENTS } from "@/components/app/home/widgets";
import { AddMediaDialog } from "@/components/app/dialogs/media-dialogs";
import type { WidgetKey } from "@/types/schema";
import { patchTheme } from "@/lib/store/actions";
import { adjustPalette, bannerGradient, extractPaletteFromImage, toCompressedDataUrl } from "@/lib/theme/palette";

const FULL_WIDTH: WidgetKey[] = ["character", "todaySchedule"];

export function HomeView() {
  const state = useAppState();
  const mounted = useMounted();
  const now = useNow(60_000);
  const summary = useCharacterSummary();
  const [editing, setEditing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [bannerBusy, setBannerBusy] = useState(false);
  const bannerInput = useRef<HTMLInputElement>(null);

  const palette = adjustPalette(state.theme.extractedPalette, state.theme.paletteAdjustments);

  const changeBanner = async (file: File) => {
    setBannerBusy(true);
    try {
      const dataUrl = await toCompressedDataUrl(file, 1024);
      const extracted = await extractPaletteFromImage(dataUrl);
      patchTheme({
        customBannerDataUrl: dataUrl,
        extractedPalette: extracted,
        paletteAdjustments: { saturationMultiplier: 1, brightnessOffset: 0 },
      });
      toast.success("Banner updated. Its colours now drive the theme.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That image could not be used.");
    } finally {
      setBannerBusy(false);
    }
  };

  const hour = now?.getHours() ?? 9;
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const widgets = state.theme.visibleWidgets;

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl border border-app-border">
        {state.theme.customBannerDataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={state.theme.customBannerDataUrl} alt="" className="absolute inset-0 h-full w-full object-cover opacity-60" />
        ) : (
          <div className="absolute inset-0" style={{ background: bannerGradient(palette, state.theme.customBannerGradient) }} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--app-bg)] via-[var(--app-bg)]/55 to-transparent" />

        <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => bannerInput.current?.click()}
            className="flex items-center gap-1 rounded-full border border-app-border bg-[var(--app-bg)]/70 px-2.5 py-1 text-[11px] text-app-text backdrop-blur"
          >
            <ImagePlus className="h-3 w-3" /> {bannerBusy ? "Working…" : "Edit banner"}
          </button>
          {state.theme.customBannerDataUrl && (
            <button
              type="button"
              onClick={() => patchTheme({ customBannerDataUrl: null })}
              aria-label="Remove banner image"
              className="grid h-7 w-7 place-items-center rounded-full border border-app-border bg-[var(--app-bg)]/70 text-app-muted backdrop-blur hover:text-app-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <Link
            href="/profile#identity"
            aria-label="Banner colours and gradient settings"
            className="grid h-7 w-7 place-items-center rounded-full border border-app-border bg-[var(--app-bg)]/70 text-app-muted backdrop-blur hover:text-app-text"
          >
            <Palette className="h-3.5 w-3.5" />
          </Link>
        </div>

        <input
          ref={bannerInput}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void changeBanner(file);
            event.target.value = "";
          }}
        />
        <div className="relative px-4 pb-4 pt-8 md:px-6 md:pb-6 md:pt-12">
          <p className="eyebrow">{now ? now.toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) : "Today"}</p>
          <h1 className="mt-1.5 text-balance text-2xl font-semibold tracking-tight md:text-4xl">
            {greeting}, {state.theme.displayName || "you"}.
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-app-muted">{state.theme.bioMantra}</p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-app-accentLine bg-app-accentSoft px-2.5 py-1 text-[11px] text-app-accent">
              <Sparkles className="h-3 w-3" /> {state.theme.focusArcBadge || "Focus arc"}
            </span>
            {state.settings.seededDemo && (
              <Link href="/profile" className="rounded-full border border-app-border px-2.5 py-1 text-[11px] text-app-muted hover:text-app-text">
                Demo vault · reset in settings
              </Link>
            )}
            <span className="rounded-full border border-app-border px-2.5 py-1 font-mono text-[11px] text-app-muted">
              {summary.character.onScheduleStreak}d streak
            </span>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="flex items-center gap-1.5 rounded-full bg-app-accent px-3.5 py-2 text-xs font-medium text-app-accentInk"
            >
              <Plus className="h-3.5 w-3.5" /> Add a video
            </button>
            <Link
              href="/schedule"
              className="rounded-full border border-app-border bg-app-bg px-3.5 py-2 text-xs text-app-text backdrop-blur"
            >
              Today&rsquo;s blocks
            </Link>
          </div>
        </div>
      </section>

      <div className="flex items-center justify-between">
        <p className="eyebrow">Dashboard</p>
        <div className="flex items-center gap-1.5">
          <Link
            href="/profile#theme"
            className="flex items-center gap-1.5 rounded-full border border-app-border px-3 py-1.5 text-[11px] text-app-muted hover:text-app-text"
          >
            <Palette className="h-3.5 w-3.5" /> Theme
          </Link>
          <button
            type="button"
            onClick={() => setEditing((value) => !value)}
            className="flex items-center gap-1.5 rounded-full border border-app-border px-3 py-1.5 text-[11px] text-app-muted hover:text-app-text"
          >
            <LayoutGrid className="h-3.5 w-3.5" /> {editing ? "Close layout" : "Edit layout"}
          </button>
        </div>
      </div>

      {editing && <LayoutEditor onDone={() => setEditing(false)} />}

      {!mounted ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="h-44 animate-pulse rounded-3xl bg-app-surface md:col-span-2" />
          <div className="h-44 animate-pulse rounded-3xl bg-app-surface" />
          <div className="h-44 animate-pulse rounded-3xl bg-app-surface" />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {widgets.map((key) => {
            const Widget = WIDGET_COMPONENTS[key];
            if (!Widget) return null;
            return (
              <div key={key} className={FULL_WIDTH.includes(key) ? "md:col-span-2" : ""}>
                <Widget />
              </div>
            );
          })}
          {widgets.length === 0 && (
            <div className="md:col-span-2 rounded-3xl border border-dashed border-app-border p-6 text-center text-sm text-app-muted">
              Every widget is hidden. Open Edit layout to bring some back.
            </div>
          )}
        </div>
      )}

      <AddMediaDialog open={addOpen} onOpenChange={setAddOpen} />
    </div>
  );
}
