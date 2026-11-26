import { JsonLd } from "@/components/seo/json-ld";
import { getT } from "@/i18n/server";
import { organizationJsonLd, websiteJsonLd } from "@/seo/jsonld";
import { buildPageMetadata } from "@/seo/metadata";

export async function homeMetadata(lang: string, file: string) {
  const t = await getT(lang);
  return buildPageMetadata({
    routeId: "home",
    lang,
    defaults: { title: t("seo.home.title"), description: t("seo.home.description") },
    file,
  });
}

export async function HomeContent({ lang }: { lang: string }) {
  const t = await getT(lang);
  return (
    <section className="flex flex-1 flex-col items-center justify-center bg-gradient-to-b from-[#4E54C8] to-[#A8C0FF] px-5 py-24 text-center text-white md:px-8">
      <JsonLd data={[websiteJsonLd(lang), organizationJsonLd(lang)]} />
      <h1 className="text-[26px] font-semibold md:text-[48px]">{t("home.hero.title")}</h1>
      <p className="mt-4 text-[16px] md:text-[24px]">{t("home.hero.subtitle")}</p>
    </section>
  );
}
