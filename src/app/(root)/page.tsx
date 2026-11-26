import { HomeContent, homeMetadata } from "@/components/home-content";
import { fallbackLng } from "@/i18n/util";

export function generateMetadata() {
  return homeMetadata(fallbackLng, "src/app/(root)/page.tsx");
}

export default function HomePage() {
  return <HomeContent lang={fallbackLng} />;
}
