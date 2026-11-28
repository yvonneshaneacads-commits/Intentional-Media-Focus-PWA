import { LibraryView } from "@/components/app/library/library-view";
import { getT } from "@/i18n/server";
import { fallbackLng } from "@/i18n/util";
import { buildPageMetadata } from "@/seo/metadata";

export async function generateMetadata() {
  const t = await getT(fallbackLng);
  return buildPageMetadata({
    routeId: "library",
    lang: fallbackLng,
    defaults: { title: t("seo.library.title"), description: t("seo.library.description") },
    file: "src/app/(root)/library/page.tsx",
  });
}

export default function LibraryPage() {
  return <LibraryView />;
}
