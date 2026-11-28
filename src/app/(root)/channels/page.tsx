import { ChannelsView } from "@/components/app/channels/channels-view";
import { getT } from "@/i18n/server";
import { fallbackLng } from "@/i18n/util";
import { buildPageMetadata } from "@/seo/metadata";

export async function generateMetadata() {
  const t = await getT(fallbackLng);
  return buildPageMetadata({
    routeId: "channels",
    lang: fallbackLng,
    defaults: { title: t("seo.channels.title"), description: t("seo.channels.description") },
    file: "src/app/(root)/channels/page.tsx",
  });
}

export default function ChannelsPage() {
  return <ChannelsView />;
}
