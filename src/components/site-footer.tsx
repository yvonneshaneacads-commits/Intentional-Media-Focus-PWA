import { getT } from "@/i18n/server";

type SiteFooterProps = {
  lang: string;
};

export async function SiteFooter({ lang }: SiteFooterProps) {
  const t = await getT(lang);

  return (
    <footer className="border-t bg-background">
      <div className="mx-auto max-w-6xl px-6 py-6 text-sm text-muted-foreground">
        © {new Date().getFullYear()} {t("common.appName")}
      </div>
    </footer>
  );
}
