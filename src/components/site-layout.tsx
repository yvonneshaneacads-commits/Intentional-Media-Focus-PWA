import type { ReactNode } from "react";
import { AppShell } from "@/components/app/app-shell";
import { Providers } from "@/components/providers";
import { I18nProvider } from "@/i18n/provider";
import { getDictionary } from "@/i18n/server";

export async function SiteLayout({ lang, children }: { lang: string; children: ReactNode }) {
  const dictionary = await getDictionary(lang);
  return (
    <I18nProvider lang={lang} dictionary={dictionary}>
      <Providers>
        <AppShell>{children}</AppShell>
      </Providers>
    </I18nProvider>
  );
}
