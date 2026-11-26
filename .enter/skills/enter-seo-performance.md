---
name: enter-seo-performance
description: Keep Core Web Vitals in the good range (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1). Use when adding images, fonts, third-party scripts, heavy components or animations.
---

## Rules

- Images: use `next/image` or `<img>` with explicit `width`/`height`; the hero/LCP image gets `priority` (or `fetchPriority="high"`) and is never `loading="lazy"` (`perf.img.priority_missing`, `perf.img.lazy_above_fold`); images after the first two use `loading="lazy"` (`perf.img.lazy_missing`). Prefer WebP/AVIF, sizes close to the rendered size, and keep each file under 400 KB (`perf.img.oversized`).
- Budget: the scripts a page loads stay under 250 KB gzip in total (`perf.js.first_load_budget`); lazy-load heavy libraries with `next/dynamic`.
- Fonts: use `next/font/local` with licensed WOFF2 files committed in the project and `display: "swap"`. The optional `src/lib/fonts.ts` exports a bundled IBM Plex Sans/Mono pairing; import `fontVariables` into a layout only when that pairing is actually used, and keep the existing CSS variables and selected weights when repairing a site. For another family or language subset, obtain the exact licensed files during authoring and preserve the license. Do not use `next/font/google`: the pinned Next 16.4.1 loaders can fail on Google's intermittent extensionless `/l/font?...&...` URLs in both Turbopack and Webpack. Do not fetch fonts during the build, replace a chosen family with a different one, or add `<link href="https://fonts.googleapis.com/...">` stylesheets (`perf.font.render_blocking`).
- Scripts: third-party scripts use `next/script` with `strategy="afterInteractive"` or `"lazyOnload"`; never a synchronous `<script src>` (`perf.script.blocking`).
- Keep pages server components; add `"use client"` only to the interactive leaf components. Load heavy client-only widgets (charts, maps, editors, 3D) with `next/dynamic(() => import(...), { ssr: false })` inside a client component, with a sized placeholder.
- Reserve space for anything that appears later (images, embeds, banners) to avoid layout shift.
- Event handlers stay short; move expensive work off the main thread or defer it with `requestIdleCallback`/`startTransition`.
- Animations start from the visible state and honor `prefers-reduced-motion` (`perf.initial_opacity_zero`).

## Verify

`pnpm seo:verify` reports no `perf.*` issues. Then run `pnpm check:browser` for the lab measurement (mobile viewport with Lighthouse throttling: Slow 4G and 4x CPU slowdown, on up to three representative pages): `perf.lab.lcp` (LCP > 2.5 s), `perf.lab.cls` (CLS > 0.1), `perf.lab.long_tasks` (main-thread blocking > 300 ms) must not appear; it also reports `runtime.hydration_error`, `runtime.js_error` and `runtime.resource_failed`, which must be fixed first. Lab numbers come from one throttled run and are indicative; field data (CrUX) is the real signal.
