import { ScheduleView } from "@/components/app/schedule/schedule-view";
import { getT } from "@/i18n/server";
import { fallbackLng } from "@/i18n/util";
import { buildPageMetadata } from "@/seo/metadata";

export async function generateMetadata() {
  const t = await getT(fallbackLng);
  return buildPageMetadata({
    routeId: "schedule",
    lang: fallbackLng,
    defaults: { title: t("seo.schedule.title"), description: t("seo.schedule.description") },
    file: "src/app/(root)/schedule/page.tsx",
  });
}

export default function SchedulePage() {
  return <ScheduleView />;
}
