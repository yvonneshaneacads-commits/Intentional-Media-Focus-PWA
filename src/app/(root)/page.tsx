import { HomeView } from "@/components/app/home/home-view";
import { getT } from "@/i18n/server";
import { fallbackLng } from "@/i18n/util";
import { buildPageMetadata } from "@/seo/metadata";

export async function generateMetadata() {
  const t = await getT(fallbackLng);
  return buildPageMetadata({
    routeId: "home",
    lang: fallbackLng,
    defaults: { title: t("seo.home.title"), description: t("seo.home.description") },
    file: "src/app/(root)/page.tsx",
  });
}

export default function HomePage() {
  return <HomeView />;
}
