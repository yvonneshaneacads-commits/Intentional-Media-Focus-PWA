import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "../globals.css";
import { SiteLayout } from "@/components/site-layout";
import { GoogleAnalytics } from "@/components/measurement/google-analytics";
import { GoogleAnalyticsHead } from "@/components/measurement/google-analytics-head";
import { EnterAnalytics } from "@/enter/analytics";
import { EnterPreviewInstrumentation } from "@/enter/preview-instrumentation";
import { fallbackLng, getLanguageDirection } from "@/i18n/util";
import { resolveContext } from "@/seo/config";
import { renderPolicyAllowsSeo } from "../../../enter/lib/render-policy-values.mjs";
import { defaultPageRobots } from "@/seo/site-indexable";
import { appPath } from "@/lib/app-paths";
import { fontVariables } from "@/lib/fonts";

export const metadata: Metadata = {
  icons: {
    icon: appPath("/icon-192.png"),
    apple: appPath("/apple-touch-icon.png"),
    shortcut: appPath("/favicon.ico"),
  },
  manifest: appPath("/manifest.webmanifest"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Deliberate",
  },
  formatDetection: { telephone: false },
  robots: defaultPageRobots(resolveContext()),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0b0d10",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const lang = fallbackLng;
  const ctx = resolveContext();
  // The artifact checker must recognize a public homepage even if it is the
  // site's only page and its author omitted generateMetadata.
  const publicRoot = ctx.defaultLocaleAtRoot && ctx.config.indexing === "index" && renderPolicyAllowsSeo(ctx.renderPolicy, "/");
  return (
    <html lang={lang} dir={getLanguageDirection(lang)} data-enter-public-root={publicRoot ? "true" : undefined}>
      <head>
        <EnterPreviewInstrumentation lang={lang} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <GoogleAnalyticsHead />
      </head>
      <body className={`flex min-h-screen flex-col ${fontVariables}`}>
        <SiteLayout lang={lang}>{children}</SiteLayout>
        <EnterAnalytics />
        <GoogleAnalytics lang={lang} />
      </body>
    </html>
  );
}
