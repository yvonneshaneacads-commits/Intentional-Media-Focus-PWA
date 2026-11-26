import { HomeContent, homeMetadata } from "@/components/home-content";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { lang } = await params;
  return homeMetadata(lang, "src/app/[lang]/page.tsx");
}

export default async function HomePage({ params }: PageProps) {
  const { lang } = await params;
  return <HomeContent lang={lang} />;
}
