import type { NextConfig } from "next";
import { withEnter } from "./enter/next.mjs";

// GitHub Pages project sites live under `/<repo-name>/`. `.github/workflows/deploy.yml`
// injects the repository name through GH_PAGES_BASE_PATH; Enter's own builds and local
// development leave it unset, so the app stays at the domain root.
const rawBasePath = (process.env.GH_PAGES_BASE_PATH || "").trim().replace(/\/+$/, "");
const normalizedBasePath =
  rawBasePath && rawBasePath !== "/" ? (rawBasePath.startsWith("/") ? rawBasePath : `/${rawBasePath}`) : "";

// Project-level Next.js options go here. `withEnter` adds the platform
// contract (policy-selected static/server output, preview instrumentation,
// dev proxy support) and must stay the default export wrapper.
const nextConfig: NextConfig = {
  ...(normalizedBasePath ? { basePath: normalizedBasePath, assetPrefix: normalizedBasePath } : {}),
  env: {
    // Inlined so client components can prefix `public/` files (manifest, icons, sw.js).
    NEXT_PUBLIC_APP_BASE_PATH: normalizedBasePath,
  },
};

export default withEnter(nextConfig);
