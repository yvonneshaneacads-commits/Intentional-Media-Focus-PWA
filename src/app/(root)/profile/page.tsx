import { ProfileView } from "@/components/app/profile/profile-view";
import { getT } from "@/i18n/server";
import { fallbackLng } from "@/i18n/util";
import { buildPageMetadata } from "@/seo/metadata";

export async function generateMetadata() {
  const t = await getT(fallbackLng);
  return buildPageMetadata({
    routeId: "profile",
    lang: fallbackLng,
    defaults: { title: t("seo.profile.title"), description: t("seo.profile.description") },
    file: "src/app/(root)/profile/page.tsx",
  });
}

export default function ProfilePage() {
  return <ProfileView />;
}
