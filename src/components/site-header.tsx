import Link from "next/link";
import { LanguageSwitcher } from "@/components/language-switcher";
import { getT } from "@/i18n/server";
import { languagePath, supportedLngs } from "@/i18n/util";

type SiteHeaderProps = {
  lang: string;
};

export async function SiteHeader({ lang }: SiteHeaderProps) {
  const t = await getT(lang);
  const home = languagePath(lang, "/");

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:shadow-md focus:outline-none focus:ring-2 focus:ring-ring"
      >
        {t("nav.skip")}
      </a>
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <Link href={home} className="text-lg font-semibold">
            {t("common.appName")}
          </Link>
          <div className="flex items-center gap-6 text-sm">
            <nav aria-label={t("nav.label")} className="flex items-center gap-6">
              <Link href={home} className="text-muted-foreground hover:text-foreground">
                {t("nav.home")}
              </Link>
            </nav>
            {supportedLngs.length > 1 && <LanguageSwitcher />}
          </div>
        </div>
      </header>
    </>
  );
}
