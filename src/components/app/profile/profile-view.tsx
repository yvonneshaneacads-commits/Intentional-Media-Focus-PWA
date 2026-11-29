"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Bell, Check, Download, ImagePlus, Palette, RotateCcw, ShieldCheck, Smartphone, Trash2, Upload, Volume2 } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { PageHeader } from "@/components/app/ui-kit";
import { CharacterSvg } from "@/components/app/character/character-svg";
import { MOOD_COPY, useCharacterSummary } from "@/components/app/character/use-character";
import {
  clearAllData,
  exportBackup,
  importBackup,
  loadDemoData,
  patchPaletteAdjustments,
  patchSettings,
  patchTheme,
  renameCharacter,
  resetTheme,
} from "@/lib/store/actions";
import {
  BANNER_STYLES,
  THEME_PRESETS,
  adjustPalette,
  bannerGradient,
  contrastRatio,
  derivePalette,
  extractPaletteFromImage,
  relativeLuminance,
  toCompressedDataUrl,
} from "@/lib/theme/palette";
import { downloadTextFile } from "@/lib/schedule";
import { promptInstall } from "@/components/app/pwa-register";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const field = "w-full rounded-lg border border-app-border bg-app-bg px-2.5 py-2 text-sm text-app-text outline-none focus:border-app-accentLine";
const label = "text-[11px] uppercase tracking-wider text-app-muted";

export function ProfileView() {
  const state = useAppState();
  const summary = useCharacterSummary();
  const iconInput = useRef<HTMLInputElement>(null);
  const bannerInput = useRef<HTMLInputElement>(null);
  const companionInput = useRef<HTMLInputElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const base = state.theme.extractedPalette;
  const palette = adjustPalette(base, state.theme.paletteAdjustments);
  const textContrast = contrastRatio(palette.textPrimary, palette.bgMain);
  const themeImage = state.theme.customIconDataUrl ?? state.theme.customBannerDataUrl;
  const themeImageLabel = state.theme.customIconDataUrl ? "icon" : "banner";
  const bytes = new Blob([JSON.stringify(state)]).size;

  const applyImagePalette = async (dataUrl: string, label: string) => {
    setBusy("palette");
    try {
      const extracted = await extractPaletteFromImage(dataUrl);
      patchTheme({
        extractedPalette: extracted,
        paletteAdjustments: { saturationMultiplier: 1, brightnessOffset: 0 },
      });
      toast.success(`Theme rebuilt from your ${label}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That image could not be read.");
    } finally {
      setBusy(null);
    }
  };

  const applyIcon = async (file: File) => {
    setBusy("icon");
    try {
      const dataUrl = await toCompressedDataUrl(file, 512);
      patchTheme({ customIconDataUrl: dataUrl });
      await applyImagePalette(dataUrl, "icon");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That image could not be used.");
      setBusy(null);
    }
  };

  const applyBanner = async (file: File) => {
    setBusy("banner");
    try {
      const dataUrl = await toCompressedDataUrl(file, 1024);
      patchTheme({ customBannerDataUrl: dataUrl });
      await applyImagePalette(dataUrl, "banner");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That image could not be used.");
      setBusy(null);
    }
  };

  const applyCompanion = async (file: File) => {
    setBusy("companion");
    try {
      const dataUrl = await toCompressedDataUrl(file, 512);
      patchTheme({ customCompanionDataUrl: dataUrl, companionMode: "image" });
      toast.success("Your image is the companion now — it floats and breathes with your mood.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "That image could not be used.");
    } finally {
      setBusy(null);
    }
  };

  const toggleNotifications = async () => {
    if (state.settings.notificationsEnabled) {
      patchSettings({ notificationsEnabled: false });
      return;
    }
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("This browser does not support notifications.");
      return;
    }
    if (Notification.permission === "denied") {
      toast.error("Notifications are blocked for this site. Allow them in your browser settings first.");
      return;
    }
    const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    patchSettings({ notificationsEnabled: permission === "granted" });
    if (permission === "granted") {
      toast.success("Reminders on. The app checks every 30 seconds while open.");
    } else {
      toast.error("Permission was not granted, so reminders stay off.");
    }
  };

  const install = async () => {
    const result = await promptInstall();
    if (result === "unavailable") {
      toast.message("Use your browser's Install / Add to Home Screen option.", {
        description: "iPhone: Share → Add to Home Screen. Android: browser menu → Install app.",
      });
    } else if (result === "accepted") {
      toast.success("Installed. Notifications and offline shell work in the installed app.");
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Profile & settings"
        title="Make it yours"
        description="Identity, theme, reminders and your data. Everything is stored locally and included in the JSON backup."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {/* ------------------------------- identity ------------------------------- */}
        <section id="identity" className="surface-card scroll-mt-20 overflow-hidden rounded-3xl md:col-span-2">
          <div className="relative h-32">
            {state.theme.customBannerDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={state.theme.customBannerDataUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="h-full w-full" style={{ background: bannerGradient(palette, state.theme.customBannerGradient) }} />
            )}
            <div className="absolute bottom-2 right-2 flex gap-1.5">
              <button
                type="button"
                onClick={() => bannerInput.current?.click()}
                className="flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white backdrop-blur"
              >
                <ImagePlus className="h-3 w-3" /> {busy === "banner" ? "Working…" : "Banner"}
              </button>
              {state.theme.customBannerDataUrl && (
                <button
                  type="button"
                  onClick={() => patchTheme({ customBannerDataUrl: null })}
                  className="rounded-full bg-black/50 px-2.5 py-1 text-[11px] text-white backdrop-blur"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <div className="relative px-4 pb-4">
            <div className="-mt-10 flex items-end gap-3">
              <button
                type="button"
                onClick={() => iconInput.current?.click()}
                className="relative grid h-20 w-20 place-items-center overflow-hidden rounded-3xl border border-app-border bg-app-surface"
                aria-label="Upload app icon"
              >
                {state.theme.customIconDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={state.theme.customIconDataUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <CharacterSvg mood={summary.mood} size={72} />
                )}
                <span className="absolute inset-x-0 bottom-0 bg-black/55 py-0.5 text-center text-[9px] text-white">
                  {busy === "icon" ? "…" : "Change"}
                </span>
              </button>
              <div className="min-w-0 pb-1">
                <p className="truncate text-lg font-semibold">{state.theme.displayName || "Your name"}</p>
                <p className="truncate text-xs text-app-muted">{state.theme.focusArcBadge}</p>
              </div>
            </div>

            <input
              ref={iconInput}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void applyIcon(file);
                event.target.value = "";
              }}
            />
            <input
              ref={bannerInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void applyBanner(file);
                event.target.value = "";
              }}
            />

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="space-y-1">
                <span className={label}>Display name</span>
                <input
                  className={field}
                  value={state.theme.displayName}
                  onChange={(event) => patchTheme({ displayName: event.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className={label}>Focus arc badge</span>
                <input
                  className={field}
                  value={state.theme.focusArcBadge}
                  onChange={(event) => patchTheme({ focusArcBadge: event.target.value })}
                />
              </label>
              <label className="space-y-1 sm:col-span-2">
                <span className={label}>Focus mantra / bio</span>
                <textarea
                  className={field}
                  rows={2}
                  value={state.theme.bioMantra}
                  onChange={(event) => patchTheme({ bioMantra: event.target.value })}
                />
              </label>
              <label className="space-y-1">
                <span className={label}>Companion name</span>
                <input
                  className={field}
                  value={state.character.name}
                  onChange={(event) => renameCharacter(event.target.value)}
                />
              </label>
              <div className="space-y-1">
                <span className={label}>Banner gradient (follows the theme)</span>
                <div className="flex gap-1.5">
                  {BANNER_STYLES.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      aria-label={style.label}
                      title={style.label}
                      aria-pressed={state.theme.customBannerGradient === style.id}
                      onClick={() => patchTheme({ customBannerGradient: style.id, customBannerDataUrl: null })}
                      className={cn(
                        "h-8 flex-1 rounded-lg border",
                        state.theme.customBannerGradient === style.id ? "border-app-accentLine" : "border-app-border",
                      )}
                      style={{ background: bannerGradient(palette, style.id) }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-app-muted">
              Your image becomes the drawn companion’s face and the notification badge (a dedicated companion image overrides it), and its colours seed the theme. The app mark itself stays as it is.
            </p>
          </div>
        </section>

        {/* ------------------------------- companion ------------------------------ */}
        <section className="surface-card rounded-3xl p-4 md:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="eyebrow">Companion</h2>
              <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-app-muted">
                Keep the drawn companion, or upload your own image. Either way it floats, breathes and glows with your mood on the dashboard, schedule header and mini player.
              </p>
            </div>
            <div className="flex gap-1 rounded-full border border-app-border p-0.5">
              {(["drawn", "image"] as const).map((mode) => {
                const disabled = mode === "image" && !state.theme.customCompanionDataUrl;
                return (
                  <button
                    key={mode}
                    type="button"
                    disabled={disabled}
                    aria-pressed={state.theme.companionMode === mode}
                    onClick={() => patchTheme({ companionMode: mode })}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px]",
                      state.theme.companionMode === mode ? "bg-app-accentSoft text-app-accent" : "text-app-muted",
                      disabled && "opacity-40",
                    )}
                  >
                    {mode === "drawn" ? "Drawn" : "My image"}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-4">
            <div className="rounded-2xl border border-app-border bg-app-bg p-1">
              <CharacterSvg
                mood={summary.mood}
                size={136}
                avatarUrl={state.theme.customIconDataUrl}
                companionImage={summary.companionImage}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => companionInput.current?.click()}
                  className="rounded-full bg-app-accent px-3 py-1.5 text-[11px] font-medium text-app-accentInk"
                >
                  {state.theme.customCompanionDataUrl ? "Replace companion image" : "Upload companion image"}
                </button>
                {state.theme.customCompanionDataUrl && (
                  <button
                    type="button"
                    onClick={() => patchTheme({ customCompanionDataUrl: null, companionMode: "drawn" })}
                    className="rounded-full border border-app-border px-3 py-1.5 text-[11px] text-app-muted hover:text-app-text"
                  >
                    Remove
                  </button>
                )}
              </div>
              <p className="text-[10px] leading-relaxed text-app-muted">
                {busy === "companion"
                  ? "Reading image…"
                  : "PNG with a transparent background looks best. Images are resized to 512 px, stored locally and never uploaded."}
              </p>
              <p className="text-[10px] text-app-muted">
                Animation: gentle float, breathing scale, mood-coloured glow and sparkles.
              </p>
            </div>
          </div>

          <input
            ref={companionInput}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void applyCompanion(file);
              event.target.value = "";
            }}
          />
        </section>

        {/* -------------------------------- theme -------------------------------- */}
        <section id="theme" className="surface-card scroll-mt-20 rounded-3xl p-4 md:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="eyebrow flex items-center gap-1.5"><Palette className="h-3.5 w-3.5" /> Theme</h2>
              <p className="mt-1 max-w-lg text-[11px] leading-relaxed text-app-muted">
                The theme follows the image you upload: its dominant tone becomes the base, its strongest colour the accent, and
                text ink is contrast-checked. You can still start from a preset or set colours yourself.
              </p>
            </div>
            <button type="button" onClick={resetTheme} className="flex items-center gap-1 text-[11px] text-app-muted hover:text-app-text">
              <RotateCcw className="h-3 w-3" /> Reset
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-app-border bg-app-bg p-2">
            {themeImage ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={themeImage} alt="" className="h-10 w-10 rounded-lg border border-app-border object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-medium">Theme source: your {themeImageLabel}</p>
                  <p className="text-[10px] text-app-muted">Uploads rebuild the theme automatically.</p>
                </div>
                <button
                  type="button"
                  onClick={() => themeImage && void applyImagePalette(themeImage, themeImageLabel)}
                  className="rounded-full border border-app-accentLine px-2.5 py-1 text-[11px] text-app-accent"
                >
                  {busy === "palette" ? "Reading…" : "Use its colours"}
                </button>
              </>
            ) : (
              <p className="px-1 py-1 text-[11px] text-app-muted">
                Upload an icon or banner above and the whole theme is rebuilt from that image.
              </p>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {THEME_PRESETS.map((preset) => {
              const active =
                base.bgMain.toLowerCase() === preset.palette.bgMain.toLowerCase() &&
                base.accentPrimary.toLowerCase() === preset.palette.accentPrimary.toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    patchTheme({
                      extractedPalette: preset.palette,
                      paletteAdjustments: { saturationMultiplier: 1, brightnessOffset: 0 },
                    })
                  }
                  className={cn(
                    "rounded-xl border p-2 text-left transition-colors",
                    active ? "border-app-accentLine bg-app-accentSoft" : "border-app-border hover:border-app-accentLine",
                  )}
                >
                  <span className="flex h-9 overflow-hidden rounded-lg border border-app-border">
                    <span className="w-1/3" style={{ background: preset.palette.bgMain }} />
                    <span className="w-1/3" style={{ background: preset.palette.bgSurface }} />
                    <span className="w-1/3" style={{ background: preset.palette.accentPrimary }} />
                  </span>
                  <span className="mt-1.5 flex items-center justify-between">
                    <span className="text-[11px] font-medium">{preset.name}</span>
                    {active && <Check className="h-3 w-3 text-app-accent" />}
                  </span>
                  <span className="block text-[10px] text-app-muted">{preset.hint}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <span className={label}>Mode</span>
              <div className="mt-1 flex gap-1 rounded-xl border border-app-border p-1">
                {([false, true] as const).map((dark) => (
                  <button
                    key={String(dark)}
                    type="button"
                    aria-pressed={base.isDark === dark}
                    onClick={() =>
                      patchTheme({
                        extractedPalette: derivePalette({
                          background: base.bgMain,
                          accent: base.accentPrimary,
                          secondary: base.accentSecondary,
                          isDark: dark,
                        }),
                      })
                    }
                    className={cn(
                      "flex-1 rounded-lg px-2 py-1.5 text-[11px]",
                      base.isDark === dark ? "bg-app-accentSoft text-app-accent" : "text-app-muted",
                    )}
                  >
                    {dark ? "Dark" : "Light"}
                  </button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-app-muted">Switching mode rebuilds the surfaces from the same base colour.</p>
            </div>

            <div>
              <span className={label}>Your colours</span>
              <div className="mt-1 grid grid-cols-3 gap-2">
                <ColorField
                  caption="Base"
                  value={base.bgMain}
                  onChange={(value) =>
                    patchTheme({
                      extractedPalette: derivePalette({
                        background: value,
                        accent: base.accentPrimary,
                        secondary: base.accentSecondary,
                        // A light base means a light theme; the mode switch stays available.
                        isDark: relativeLuminance(value) < 0.5,
                      }),
                    })
                  }
                />
                <ColorField
                  caption="Accent"
                  value={base.accentPrimary}
                  onChange={(value) =>
                    patchTheme({
                      extractedPalette: derivePalette({
                        background: base.bgMain,
                        accent: value,
                        secondary: base.accentSecondary,
                        isDark: base.isDark,
                      }),
                    })
                  }
                />
                <ColorField
                  caption="Second"
                  value={base.accentSecondary}
                  onChange={(value) =>
                    patchTheme({
                      extractedPalette: derivePalette({
                        background: base.bgMain,
                        accent: base.accentPrimary,
                        secondary: value,
                        isDark: base.isDark,
                      }),
                    })
                  }
                />
              </div>
              <p className="mt-1 text-[10px] text-app-muted">
                Any icon or banner you upload re-extracts the palette; the app mark stays as it is.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <span className={label}>Interface font</span>
              <div className="mt-1 grid grid-cols-3 gap-1">
                {([
                  { id: "sans", label: "Sans", css: 'var(--font-sans), system-ui, sans-serif' },
                  { id: "mono", label: "Mono", css: 'var(--font-mono), ui-monospace, monospace' },
                  { id: "serif", label: "Serif", css: 'Georgia, "Times New Roman", serif' },
                ] as const).map((font) => (
                  <button
                    key={font.id}
                    type="button"
                    aria-pressed={state.theme.fontFamily === font.id}
                    onClick={() => patchTheme({ fontFamily: font.id })}
                    style={{ fontFamily: font.css }}
                    className={cn(
                      "rounded-lg border px-2 py-2 text-[11px]",
                      state.theme.fontFamily === font.id
                        ? "border-app-accentLine bg-app-accentSoft text-app-accent"
                        : "border-app-border text-app-muted hover:text-app-text",
                    )}
                  >
                    Aa · {font.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className={label}>Interface size</span>
              <div className="mt-1 flex gap-1 rounded-xl border border-app-border p-1">
                {([
                  { id: "compact", label: "Compact" },
                  { id: "default", label: "Default" },
                  { id: "large", label: "Large" },
                ] as const).map((size) => (
                  <button
                    key={size.id}
                    type="button"
                    aria-pressed={state.theme.fontScale === size.id}
                    onClick={() => patchTheme({ fontScale: size.id })}
                    className={cn(
                      "flex-1 rounded-lg px-2 py-1.5 text-[11px]",
                      state.theme.fontScale === size.id ? "bg-app-accentSoft text-app-accent" : "text-app-muted",
                    )}
                  >
                    {size.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-1.5">
            {(["bgMain", "bgSurface", "bgElevated", "accentPrimary", "accentSecondary", "textPrimary"] as const).map((key) => (
              <div key={key} className="rounded-lg border border-app-border p-1">
                <div className="h-10 rounded" style={{ background: palette[key] }} />
                <p className="mt-1 truncate font-mono text-[9px] text-app-muted">{key}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-3">
            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] text-app-muted">
                <span>Saturation</span>
                <span className="font-mono">{state.theme.paletteAdjustments.saturationMultiplier.toFixed(2)}×</span>
              </span>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={state.theme.paletteAdjustments.saturationMultiplier}
                onChange={(event) => patchPaletteAdjustments({ saturationMultiplier: Number(event.target.value) })}
                className="w-full accent-[var(--app-accent)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="flex justify-between text-[11px] text-app-muted">
                <span>Surface brightness</span>
                <span className="font-mono">{state.theme.paletteAdjustments.brightnessOffset.toFixed(3)}</span>
              </span>
              <input
                type="range"
                min={-0.06}
                max={0.06}
                step={0.005}
                value={state.theme.paletteAdjustments.brightnessOffset}
                onChange={(event) => patchPaletteAdjustments({ brightnessOffset: Number(event.target.value) })}
                className="w-full accent-[var(--app-accent)]"
              />
            </label>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-app-border px-3 py-2 text-[11px]">
            <span className="text-app-muted">Body text contrast</span>
            <span className={cn("font-mono", textContrast >= 4.5 ? "text-app-accent" : "text-red-500")}>
              {textContrast.toFixed(1)}:1 · {textContrast >= 7 ? "AAA" : textContrast >= 4.5 ? "AA" : "too low"}
            </span>
          </div>
        </section>

        {/* ------------------------------ reminders ------------------------------ */}
        <section className="surface-card rounded-3xl p-4">
          <h2 className="eyebrow">Reminders &amp; install</h2>
          <div className="mt-3 flex items-start justify-between gap-3 rounded-xl border border-app-border p-3">
            <div>
              <p className="flex items-center gap-1.5 text-sm font-medium"><Bell className="h-4 w-4" /> Block reminders</p>
              <p className="mt-1 text-[11px] leading-relaxed text-app-muted">
                A 30-second check fires a browser notification before each block. On iPhone this needs the installed (home-screen) app.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleNotifications()}
              aria-pressed={state.settings.notificationsEnabled}
              className={`h-6 w-11 shrink-0 rounded-full border transition-colors ${state.settings.notificationsEnabled ? "border-app-accent bg-app-accent" : "border-app-border bg-app-elevated"}`}
            >
              <span className={`block h-4 w-4 rounded-full bg-white transition-transform ${state.settings.notificationsEnabled ? "translate-x-6" : "translate-x-1"}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void install()}
            className="mt-2 flex w-full items-center justify-between rounded-xl border border-app-border p-3 text-left"
          >
            <span>
              <span className="flex items-center gap-1.5 text-sm font-medium"><Smartphone className="h-4 w-4" /> Install as an app</span>
              <span className="mt-1 block text-[11px] text-app-muted">Adds a home-screen icon and the offline shell.</span>
            </span>
            <span className="text-[11px] text-app-accent">Install</span>
          </button>
        </section>

        {/* ----------------------------- audio mode ------------------------------ */}
        <section className="surface-card rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="eyebrow flex items-center gap-1.5"><Volume2 className="h-3.5 w-3.5" /> Screen-off audio instances</h2>
            <span className="text-[11px] text-app-muted">Tried in order</span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-app-muted">
            Audio mode asks these public Piped/Invidious API bases for a direct audio stream. They are community-run, so any of them can be slow or offline; the player falls back down the list and tells you what happened.
          </p>
          <div className="mt-3 space-y-2">
            {state.settings.audioEndpoints.map((endpoint, index) => (
              <div key={`${endpoint}-${index}`} className="flex gap-2">
                <input
                  className={field}
                  value={endpoint}
                  onChange={(event) => {
                    const next = [...state.settings.audioEndpoints];
                    next[index] = event.target.value;
                    patchSettings({ audioEndpoints: next });
                  }}
                  placeholder="https://pipedapi.example.com"
                />
                <button
                  type="button"
                  onClick={() => patchSettings({ audioEndpoints: state.settings.audioEndpoints.filter((_, position) => position !== index) })}
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-app-border text-app-muted hover:text-red-500"
                  aria-label="Remove endpoint"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => patchSettings({ audioEndpoints: [...state.settings.audioEndpoints, ""] })}
              className="rounded-full border border-app-border px-3 py-1.5 text-[11px] text-app-text"
            >
              + Add endpoint
            </button>
          </div>
        </section>

        {/* ------------------------------- backup -------------------------------- */}
        <section className="surface-card rounded-3xl p-4">
          <h2 className="eyebrow">Backup &amp; restore</h2>
          <p className="mt-2 text-[11px] leading-relaxed text-app-muted">
            One JSON file holds your whole vault, theme, schedules and companion. Storage used: {(bytes / 1024).toFixed(1)} KB.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => downloadTextFile(`deliberate-backup-${new Date().toISOString().slice(0, 10)}.json`, exportBackup(), "application/json")}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" /> Export backup
            </Button>
            <Button size="sm" variant="outline" className="border-app-border bg-transparent text-app-text" onClick={() => importInput.current?.click()}>
              <Upload className="mr-1.5 h-3.5 w-3.5" /> Import backup
            </Button>
            <input
              ref={importInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                const text = await file.text();
                const result = importBackup(text);
                if (!result.ok) toast.error(result.error ?? "Import failed.");
              }}
            />
          </div>
          <p className="mt-2 flex items-center gap-1.5 text-[11px] text-app-muted">
            <ShieldCheck className="h-3 w-3" /> Nothing leaves this device; there is no account.
          </p>
        </section>

        {/* -------------------------------- data --------------------------------- */}
        <section className="surface-card rounded-3xl p-4">
          <h2 className="eyebrow">Data controls</h2>
          <p className="mt-2 text-[11px] leading-relaxed text-app-muted">
            {state.settings.seededDemo ? "You are looking at demo content. " : ""}
            Clearing removes videos, folders, channels, blocks and stats but keeps your theme and name.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="outline" className="border-app-border bg-transparent text-app-text" onClick={() => { loadDemoData(); toast.success("Demo vault restored."); }}>
              Load demo vault
            </Button>
            {confirmClear ? (
              <span className="flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-2 py-1 text-[11px] text-red-500">
                Delete everything?
                <button type="button" className="rounded-full bg-red-500/15 px-2 py-0.5" onClick={() => { clearAllData(); setConfirmClear(false); toast.success("Vault cleared."); }}>
                  Yes, clear
                </button>
                <button type="button" className="rounded-full border border-red-500/30 px-2 py-0.5" onClick={() => setConfirmClear(false)}>
                  Cancel
                </button>
              </span>
            ) : (
              <Button size="sm" variant="outline" className="border-red-500/30 bg-transparent text-red-500" onClick={() => setConfirmClear(true)}>
                Clear vault
              </Button>
            )}
          </div>
          <p className="mt-3 text-[11px] text-app-muted">
            Mood today: <span className={MOOD_COPY[summary.mood].tone}>{MOOD_COPY[summary.mood].label}</span> · weekly growth{" "}
            {Math.round(summary.ratio.growthPct)}% · on-schedule {Math.round(summary.scheduleRate)}%
          </p>
          <Link href="/" className="mt-2 inline-block text-[11px] text-app-accent hover:underline">
            Edit dashboard layout on Home
          </Link>
        </section>
      </div>
    </div>
  );
}

function ColorField({ caption, value, onChange }: { caption: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1">
      <span className="text-[10px] uppercase tracking-wider text-app-muted">{caption}</span>
      <span className="flex items-center gap-1.5 rounded-lg border border-app-border bg-app-bg p-1">
        <input
          type="color"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="h-7 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent"
          aria-label={`${caption} colour`}
        />
        <span className="truncate font-mono text-[9px] text-app-muted">{value}</span>
      </span>
    </label>
  );
}
