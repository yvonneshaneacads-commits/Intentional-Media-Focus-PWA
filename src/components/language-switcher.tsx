"use client";

import { Check, Globe } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

import { buildLanguageLinks } from "@/i18n/language-links";
import { fallbackLng, languageOptions, localeRouting, normalizeLanguage } from "@/i18n/util";
import { cn } from "@/lib/utils";

type LanguageSwitcherProps = {
  className?: string;
};

/**
 * Disclosure of real links, one per language, pointing at the same page in that
 * language. The links are in the prerendered HTML, so crawlers, AI readers and
 * no-JS visitors can follow them; script only closes the list and remembers the
 * choice in the i18next cookie. Each language is its own static document, so
 * links stay plain <a> (full navigation) rather than client-side <Link>.
 */
export const LanguageSwitcher = ({ className }: LanguageSwitcherProps) => {
  const { t, i18n } = useTranslation();
  const pathname = usePathname() ?? "/";
  const currentLanguage = normalizeLanguage(i18n.language) ?? fallbackLng;
  const links = buildLanguageLinks(pathname, currentLanguage, languageOptions, localeRouting);
  const current = links.find((link) => link.current);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (returnFocus: boolean) => {
      const details = detailsRef.current;
      if (!details?.open) return;
      details.open = false;
      if (returnFocus) details.querySelector("summary")?.focus();
    };
    const onPointerDown = (event: PointerEvent) => {
      if (!detailsRef.current?.contains(event.target as Node)) close(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <details
      ref={detailsRef}
      className={cn("relative", className)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) event.currentTarget.open = false;
      }}
    >
      <summary className="flex min-w-[140px] cursor-pointer list-none items-center justify-between gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm [&::-webkit-details-marker]:hidden">
        <span className="flex items-center gap-2">
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">{t("nav.language")}: </span>
          {current?.label}
        </span>
      </summary>
      <ul className="absolute right-0 z-50 mt-1 min-w-full rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
        {links.map((link) => (
          <li key={link.code}>
            <a
              href={link.href}
              hrefLang={link.code}
              lang={link.code}
              aria-current={link.current ? "true" : undefined}
              onClick={() => {
                document.cookie = `i18next=${encodeURIComponent(link.code)}; path=/; max-age=31536000; samesite=lax`;
              }}
              className="flex items-center justify-between gap-3 rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground focus:outline-none"
            >
              {link.label}
              {link.current ? <Check className="h-4 w-4" aria-hidden="true" /> : null}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
};
