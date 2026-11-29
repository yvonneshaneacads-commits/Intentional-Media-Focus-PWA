"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Flame, Home, LibraryBig, Radio, UserRound } from "lucide-react";
import { useAppState } from "@/hooks/use-app-state";
import { useCharacterSummary } from "@/components/app/character/use-character";
import { cn } from "@/lib/utils";

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/library", label: "Library", icon: LibraryBig },
  { href: "/channels", label: "Channels", icon: Radio },
  { href: "/schedule", label: "Schedule", icon: CalendarDays },
  { href: "/profile", label: "Profile", icon: UserRound },
] as const;

export function AppMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <rect width="32" height="32" rx="9" fill="var(--app-elevated)" />
      <path d="M4.4 4.6 15.8 9.2 12 16.9Z" fill="#f3a161" />
      <path d="M27.6 4.6 16.2 9.2 20 16.9Z" fill="#f3a161" />
      <path d="M9.1 7.1 15 9.4 12.6 14.2Z" fill="#2a1a12" />
      <path d="M22.9 7.1 17 9.4 19.4 14.2Z" fill="#2a1a12" />
      <path d="M16 8.2c5.4 0 8.7 3.6 8.7 8.2 0 4.5-4 8.2-8.7 10.9-4.7-2.7-8.7-6.4-8.7-10.9 0-4.6 3.3-8.2 8.7-8.2Z" fill="#f3a161" />
      <path d="M16 17.6c2.6 0 4.4 1.9 4.4 4 0 2.4-2.3 4.2-4.4 5.3-2.1-1.1-4.4-2.9-4.4-5.3 0-2.1 1.8-4 4.4-4Z" fill="#fdf3e7" />
      <circle cx="12.9" cy="14.6" r="1.35" fill="#0b0d10" />
      <circle cx="19.1" cy="14.6" r="1.35" fill="#0b0d10" />
      <path d="M16 20.6l1.8 1.7-1.8 1.9-1.8-1.9Z" fill="#0b0d10" />
    </svg>
  );
}

export function TopBar() {
  const state = useAppState();
  const summary = useCharacterSummary();
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-app-border bg-app-bg px-4 py-3 backdrop-blur md:hidden">
      <Link href="/" className="flex items-center gap-2" aria-label="Deliberate home">
        <AppMark />
        <span className="text-sm font-semibold tracking-tight">Deliberate</span>
      </Link>
      <div className="flex items-center gap-2">
        {state.settings.seededDemo && (
          <Link
            href="/profile"
            className="rounded-full border border-app-accentLine bg-app-accentSoft px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-app-accent"
          >
            Demo
          </Link>
        )}
        <span className="flex items-center gap-1 rounded-full border border-app-border px-2 py-1 font-mono text-[11px] text-app-text">
          <Flame className="h-3.5 w-3.5 text-app-accent2" />
          {summary.character.onScheduleStreak}d
        </span>
      </div>
    </header>
  );
}

export function SideNav() {
  const pathname = usePathname();
  const state = useAppState();
  const summary = useCharacterSummary();

  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-app-border bg-app-surface px-4 py-6 md:flex">
      <Link href="/" className="flex items-center gap-2.5 px-2">
        <AppMark size={34} />
        <span>
          <span className="block text-sm font-semibold leading-tight">Deliberate</span>
          <span className="block text-[10px] uppercase tracking-[0.18em] text-app-muted">watch on purpose</span>
        </span>
      </Link>

      <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                active
                  ? "bg-app-accentSoft text-app-text"
                  : "text-app-muted hover:bg-app-elevated hover:text-app-text",
              )}
            >
              <Icon className={cn("h-4 w-4", active && "text-app-accent")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto space-y-3">
        <div className="rounded-2xl border border-app-border bg-app-bg p-3">
          <p className="eyebrow">Streak</p>
          <p className="mt-1 flex items-center gap-2 font-mono text-2xl">
            <Flame className="h-5 w-5 text-app-accent2" />
            {summary.character.onScheduleStreak}d
          </p>
          <p className="mt-1 text-[11px] leading-snug text-app-muted">
            {state.character.onScheduleStreak >= 3
              ? "1.25× XP is active on watched minutes."
              : "Three on-schedule days unlock 1.25× XP."}
          </p>
        </div>
        <p className="px-2 text-[10px] leading-relaxed text-app-muted">
          Local-first. Your vault lives in this browser.
        </p>
      </div>
    </aside>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Primary"
      className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-app-border bg-app-bg backdrop-blur md:hidden"
    >
      <ul className="mx-auto flex max-w-md items-stretch justify-between px-2 py-1.5">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px]",
                  active ? "text-app-accent" : "text-app-muted",
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
