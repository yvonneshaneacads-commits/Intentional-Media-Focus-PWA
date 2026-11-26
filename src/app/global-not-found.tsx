import type { Metadata } from "next";
import "./globals.css";
import { EnterPreviewInstrumentation } from "@/enter/preview-instrumentation";
import { getT } from "@/i18n/server";
import { fallbackLng, getLanguageDirection, languagePath } from "@/i18n/util";

// Exported as dist/404.html: Cloudflare Pages serves it with a real 404 for
// every unknown URL.
export const metadata: Metadata = {
  title: "404",
  robots: { index: false, follow: true },
};

export default async function GlobalNotFound() {
  const t = await getT(fallbackLng);

  return (
    <html lang={fallbackLng} dir={getLanguageDirection(fallbackLng)}>
      <head>
        <EnterPreviewInstrumentation lang={fallbackLng} />
      </head>
      <body>
        <main className="flex min-h-screen items-center justify-center bg-gray-100 px-6">
          <div className="text-center">
            <h1 className="mb-4 text-4xl font-bold">404</h1>
            <p className="mb-4 text-xl text-gray-600">{t("notFound.title")}</p>
            <a href={languagePath(fallbackLng, "/")} className="text-blue-600 underline hover:text-blue-800">
              {t("notFound.actions.backHome")}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
