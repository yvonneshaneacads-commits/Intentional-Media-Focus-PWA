# Code Guideline

This project is a **Next.js (App Router) site, static by default**: without `enter.render.json`, every page is prerendered at build time (`output: "export"`) and published as static files. A deliberate server policy can select the pinned OpenNext runtime when the trusted platform publishing capabilities admit it. The qualified server profile is limited to anonymous GET/HEAD requests for public data; authenticated SSR, mutation endpoints, Server Actions and ISR remain unsupported. Search engines, AI crawlers and link previews must receive full initial HTML in either mode. Read `.enter/skills/enter-render-policy.md` before selecting or changing rendering strategy; project files cannot enable platform capabilities or authorize deployment.

## Project Structure Overview

```
project-root/
  ├── .enter/skills/         # Agent rules (SEO, analytics); read the matching skill before changing that area
  ├── enter/                 # Platform build tooling (withEnter, postbuild, SEO checks) — do not edit
  ├── i18n.config.json       # Language manifest: fallback language, labels, detection aliases, direction
  ├── enter.ga4.json         # Optional public user-owned GA4 config; null defaults, exact published hostname, consent required
  ├── seo.config.json        # Site identity, indexing and AI preferences, per-page overrides
  ├── enter.render.json      # Optional explicit static/server strategy; absence keeps static export
  ├── enter.artifact.json    # Generated build facts; never edit to change rendering or admission
  ├── next.config.ts         # Project Next.js options, wrapped by withEnter() — keep the wrapper
  ├── public/                # Static files (images, icons, og image); public/locales/{code}.json translations; regular files only, the build rejects symbolic links
  ├── src/
  │   ├── app/
  │   │   ├── (root)/        # Actual homepage and default-language pages at unprefixed URLs
  │   │   │   ├── page.tsx   # Dashboard
  │   │   │   ├── library/   # Playlist vault
  │   │   │   ├── channels/  # Curated channel catalog
  │   │   │   ├── schedule/  # Calendar, blocks and .ics export
  │   │   │   └── profile/   # Profile, theme engine, backup, settings
  │   │   ├── _locales/     # Non-routable Next starter for explicitly requested additional languages
  │   │   ├── global-not-found.tsx  # Static 404.html or a real server HTTP 404
  │   │   ├── sitemap.ts     # Static entries() or bounded server publicSource enumeration
  │   │   ├── robots.ts      # Generated from seo.config.json
  │   │   └── globals.css    # Global styles and theme tokens
  │   ├── components/        # Reusable components; ui/ holds shadcn components; seo/ holds <JsonLd>
  │   │   ├── app/           # App shell, nav, player, gates, views, widgets (Deliberate)
  │   │   └── measurement/   # Optional user-owned GA4 head/client binding
  │   ├── types/schema.ts    # Stored entities and AppState (localStorage `app_state_v1`)
  │   ├── lib/store/         # External store + actions; storage/ holds the adapter, seed and migrations
  │   ├── lib/schedule.ts    # Occurrence/window maths, locks and .ics
  │   ├── lib/merit.ts       # XP/HP, streaks and character mood
  │   ├── lib/theme/         # Canvas quantizer, contrast enforcement and CSS variables
  │   ├── enter/             # Enter platform components (analytics, preview instrumentation) — do not edit
  │   ├── hooks/             # Custom React hooks (client-only)
  │   ├── i18n/              # util.ts (manifest helpers; re-exported by config.ts), server.ts (getT), provider.tsx (client provider)
  │   ├── assets/fonts/      # Licensed, committed font files; ibm-plex/ includes the optional Sans/Mono pairing
  │   ├── lib/               # Utility functions; fonts.ts is the local-font pairing; measurement/ holds GA4 consent/events
  │   ├── seo/               # Route registry, metadata, structured data, config, bounded public-sitemap helper
  │   └── analytics.ts       # Enter analytics bootstrap
  ├── package.json
  └── tailwind.config.ts
```

**Important:** Whenever a module or page is added or removed, update this document immediately.

## Legacy framework upgrade

For a legacy framework upgrade, read [the migration skill](.enter/skills/enter-seo-prerender-migrate.md). Keep existing `src/main.tsx` and `babel-plugin-inject-source.js` byte-for-byte; Next.js can leave these files inactive. Confirm their active imports/configuration are retired before adding only necessary exact entry-point exclusions to TypeScript/lint. Keep real application checks enabled. This workflow does not promise a staged template directory or a separate rollback transaction.

## Next.js Static Export Rules

These rules apply to static deployment, including the default with no policy. Static pages are built once and served as files:

- **Allowed:** server components, `generateMetadata`, `generateStaticParams`, `next/link`, `next/navigation` hooks in client components, `next/image` (always with `width`/`height`), `next/font`, `next/script`, `next/dynamic`.
- **Not available:** Server Actions (`"use server"`), `cookies()`, `headers()`, `draftMode()`, middleware/`proxy.ts`, API route handlers (other than the generated `sitemap.ts` / `robots.ts`), ISR/timed revalidation (`revalidate = false` remains a static-compatible metadata setting), `dynamicParams = true`, rewrites/redirects/headers in `next.config.ts`. Backend features use Enter Cloud (Supabase) from client components.
- **Dynamic routes** (`[slug]`) must list every public value: `entries()` in `src/seo/routes.ts`, `generateStaticParams` and `export const dynamicParams = false` in the page.
- **Client components:** add `"use client"` to any component using state, effects, event handlers, refs, browser APIs (`window`, `document`, `localStorage`), TanStack Query, Supabase, or interactive shadcn/Radix parts. Keep `"use client"` at the leaves; pages and layouts stay server components.
- **Fonts:** use `next/font/local` and committed, licensed WOFF2 assets. `src/lib/fonts.ts` provides optional IBM Plex Sans (400/500/600) and Mono (400/500) exports with `--font-sans` / `--font-mono`; reuse them when that pairing is selected. Preserve the chosen family, weights and CSS-variable names when repairing a site. Obtain additional licensed families/subsets during authoring, never during a build. Avoid `next/font/google`: Next 16.4 intermittently fails to parse Google's extensionless, multi-query font URLs in both compilers. Do not switch the bundler or remove the chosen typography as a workaround.
- **Browser APIs** only inside `useEffect` or event handlers — the HTML is rendered in Node at build time.
- **Environment variables:** do not use `process.env.*` / `import.meta.env.*` for app configuration; they are not available at runtime.

## Explicit Public Server Mode

- Select server mode only for a stated public-data requirement, with a valid `enter.render.json` and verified trusted platform publishing capabilities. Keep `withEnter`, the pinned Next/OpenNext adapter and platform build scripts; do not self-enable capabilities, edit generated facts or deploy directly with Wrangler.
- Public request-time pages use `force-dynamic` and anonymous `cache: "no-store"` reads from an explicitly approved public source. Body and `generateMetadata` share the same record/request-local read; resolve missing/deleted records before streaming to return a real HTTP 404. Browser state, Supabase sessions and Enter editor/Auth0 login are not server authorization.
- Keep the published Worker profile GET/HEAD-only. Do not add authenticated SSR, private initial data, Worker mutation/API workflows, Server Actions, writable caches or ISR. Existing browser-side Enter Cloud integrations remain subject to their own authentication and access rules. A policy/access/noindex declaration does not implement authentication. `headers()` is used by the canonical sitemap only in its server branch as a dynamic signal; it is not permission to read or forward credentials.
- Server sitemap URLs come from a bounded `RouteDefinition.publicSource` in `src/seo/routes.ts`, using `src/seo/public-sitemap.ts`. Keep `entries()` for the static/export/editor snapshot (`() => []` for an SSR-only route). Exclude restricted/noindex/private paths, keep canonical URLs on the platform-approved site origin, and preserve partial coverage and source limits. Do not add `dynamicParams = false` or a closed static parameter list to an SSR route that must accept new records.
- The trusted host supplies the opaque `ENTER_RELEASE_ID` and exact `ENTER_ASSET_PREFIX=/_enter/assets/<releaseID>` before a published server build. Preserve the generated release-prefixed HTML/RSC asset URLs. The host validates `node enter/runtime-package.mjs --output=.enter-runtime/package.json` and owns provider metadata, bindings and release activation; never copy account/deployment credentials into project files. A local package or successful scan does not itself authorize publishing.
- Browser APIs remain inside client effects/handlers. Runtime configuration is limited to explicitly supported public/template settings and approved public origins; do not assume arbitrary environment variables, secrets or bindings are available.

## Directory Responsibilities

- **src/app/(root)/**: one folder per default-language page (`src/app/(root)/pricing/page.tsx` → `/pricing/`). Page-specific components live next to the page. Keep `<EnterPreviewInstrumentation />` first in `<head>` and `<EnterAnalytics />` in `<body>` of the content layout. Only explicitly requested additional languages use `src/app/[lang]/`.
- **src/seo/routes.ts**: the registry of public pages. Every page must be registered with a stable `id`; this drives metadata, hreflang, robots and SEO overrides. Static sitemap URLs use `entries()`; server dynamic URLs require an explicit bounded anonymous `publicSource`. Keep the platform helper's validation/limits.
- **seo.config.json**: site name, default title/description, title template, default social image, logo, per-locale site texts, `indexing`, `ai` preferences and `route_overrides` (edited by the Enter SEO panel; preserve existing entries).
- **i18n.config.json** + **public/locales/{code}.json**: languages and flat dotted-key translations; the `fallbackLng` file owns the canonical key set.
- **src/components/**: reusable components. `ui/` is shadcn scaffolding — use, don't rewrite. `measurement/` owns the optional user-GA4 head marker, client route binding and working site consent preferences; it is independent of Enter Analytics.
- **enter.ga4.json** + **src/lib/measurement/**: controlled public user-owned GA4 installation and shared-loader/consent lifecycle. Null ID/hostname disables it. Read `src/lib/measurement/README.md` before installation or migration; reuse an existing consent owner, preserve GSC snippets/sitemap, and never put secrets or a default destination in this config.
- **src/hooks/**: one client hook per file.
- **src/lib/**: framework-agnostic utilities.
- **enter/** and **src/enter/**: Enter platform integration. Do not edit or remove.

## How to Add New Code

### 1. Adding a Page

1. Create `src/app/(root)/<route>/page.tsx` (folder names are URL segments; use kebab-case). For a multilingual site, add the translated route under `src/app/[lang]/<route>/` too. Never create Vite-style `src/pages/`, `src/App.tsx` or a root `index.html`: Next treats `src/pages/` as the Pages Router, and the build stops when any of them exists.
2. Register it in `src/seo/routes.ts`: `{ id: "pricing", path: "/pricing" }`.
3. Add `seo.pricing.title`, `seo.pricing.description` and actual visible copy to the requested language dictionaries.
4. Export metadata and render with the same page language:

```tsx
import { getT } from "@/i18n/server";
import { fallbackLng } from "@/i18n/util";
import { buildPageMetadata } from "@/seo/metadata";

export async function generateMetadata() {
  const t = await getT(fallbackLng);
  return buildPageMetadata({
    routeId: "pricing",
    lang: fallbackLng,
    defaults: { title: t("seo.pricing.title"), description: t("seo.pricing.description") },
    file: "src/app/(root)/pricing/page.tsx",
  });
}

export default async function PricingPage() {
  const t = await getT(fallbackLng);
  return <h1>{t("pricing.title")}</h1>;
}
```

5. Link using `languagePath(lang, "/pricing")`: the default language remains `/pricing/`, even when another language has its own prefix.

Static dynamic page (`/blog/[slug]`): registry entry `{ id: "blog-post", path: "/blog/[slug]", entries: () => posts.map((p) => ({ params: { slug: p.slug } })) }`, and in the page:

```tsx
import { staticParamsFor } from "@/seo/registry";

export const dynamicParams = false;
export const generateStaticParams = () => staticParamsFor("blog-post");
```

For a catch-all path such as `/docs/[[...slug]]`, registry entries use slash-separated strings (`{ slug: "guide/start" }`) or omit the optional key for the parent. `staticParamsFor` converts these to the arrays Next expects. Pass the page's resolved Next `params` directly to `buildPageMetadata` so canonical and sitemap paths match.

For an explicitly selected public SSR page, follow `enter-render-policy` and the server-mode rules above instead of the static parameter example. Keep the body and metadata request-time, and wire only known public sitemap URLs through `publicSource`.

Pages that need login: register with `access: "restricted"` (noindex, excluded from the sitemap) and load user data in client components behind the site's existing authentication. This does not qualify authenticated SSR or create authentication.

### 2. Adding a Component

- Put reusable components in `src/components/` (group related ones in subfolders); page-only components next to the page.
- Server component by default; add `"use client"` only when it needs interactivity or browser APIs.
- Keep components small (< 100 lines) and single-purpose.

### 3. Adding a Hook

- `src/hooks/use-feature.ts`, one hook per file, `"use client"` at the top.

### 4. Adding Utilities

- `src/lib/`, grouped by topic.

### 5. Adding or Updating Languages

- Start new sites in English. Use another language only when the user explicitly requests it. For a single-language app, configure just that language in `i18n.config.json` and `public/locales/{code}.json`. Keep `defaultLocaleAtRoot: true` so the homepage and inner pages have no language prefix.
- Only when additional languages are explicitly requested, follow the README's [Adding a language](README.md#adding-a-language) steps. Activate `src/app/[lang]/` from the private starter, translate the visible body as well as metadata, and preserve unprefixed default-language URLs. Use this Next.js project’s built-in helpers instead of a Vite installer. Preserve existing paths for older multilingual sites.
- Server components use `getT(lang)`; client components use `useTranslation()` from `react-i18next`. Do not create a second i18n instance or load translations over HTTP.

## SEO, Performance and Analytics

Before changing pages, read the matching skill in `.enter/skills/`:

- `enter-seo-metadata` — titles, descriptions, routes, sitemap, robots
- `enter-seo-semantics` — headings, landmarks, links, images, server-rendered text
- `enter-seo-structured-data` — JSON-LD
- `enter-seo-performance` — images, fonts, scripts, Core Web Vitals
- `enter-seo-fix` — fixing issues from the SEO panel or mode-appropriate verification
- `enter-seo-prerender-migrate` — an explicitly requested Vite-to-Next upgrade through ordinary Chat, verified template-reference requirements and protected legacy entry points
- `enter-render-policy` — default static versus explicit public server mode, admission and partial runtime SEO
- `enter-analytics-auto` — analytics

Before handing off a generated site, write real `seo.<route-id>.title` and `seo.<route-id>.description` static/fallback copy for every route (including the existing home page) in every locale dictionary. Public request-time record metadata may use that record's actual title/description through `buildPageMetadata` defaults, shared with the body; keep labels/templates and fallback copy translated. Keep these entries when replacing `public/locales/*.json`; a `t()` call without its key is incomplete work. Missing `seo.*` keys fail at render/build time, and raw keys in generated title/description, social-card metadata or h1 fail the artifact gate (`content.untranslated_key`). Correct the source copy instead of changing the check.

When you build the first real page, set the site's own name and description in `seo.config.json` (`site.name`, `default_title`, `title_template`, `description`) and in `public/locales/*.json` (`common.appName`, `seo.home.*`). The placeholder exemption applies only to the untouched starter homepage and its translations. After adding a real page, any indexable page that still says "Your App Name" fails the build (`content.template_placeholder`), even if the starter hero remains.

In static mode, check your work with `pnpm seo:verify --strict` (production-mode build plus the SEO checks; `--rules=<ids>` confirms a targeted fix; report in `reports/seo/report.json`). In server mode, validate/build the policy and artifact, then use `node enter/runtime-seo-run.mjs --paths=/en/public-path/ --strict` for bounded public document/link-preview checks in an isolated local Worker. The usual report path is the same, but runtime reports keep `score.total: null`, partial/unknown coverage and `coverage_complete: false`; static/browser checks cannot establish a server-wide pass. Inspect initial response HTML metadata in the selected mode. Every public page calls `buildPageMetadata` and is registered in `src/seo/routes.ts`; an unregistered page inherits the layout default, so it can be indexable but has no canonical and stays out of the sitemap. The build fails on such a page (`route.unregistered`) and on a public page whose exported `<main>` is empty or only a loading state (`content.empty`, `content.loading_only`); pages that are private or app-only are registered with `access: "restricted"` or `indexing: "noindex"`.

### 6. Updating Page Metadata (SEO & Social Sharing)

- **Never hand-write `og:*` or `twitter:*` tags.** `src/seo/` emits them for every page from the same resolved title, description and image that feed `<title>` and the meta description. Changing a page's title or description (its route `defaults`, or `seo.config.json`) updates the link preview (WhatsApp, X, Slack, etc.) with it; there is nothing to keep in sync by hand.
- **The share image is `site.default_social_image` in `seo.config.json`.** It ships pointing at the Enter share image (1200×630) with `default_social_image_size`. When the project has its own preview image, replace the image and either update `default_social_image_size` to the real size or remove it; a page can use another image through `defaults.socialImage`.
- **Share images must resolve to absolute URLs**, because link-preview crawlers do not resolve relative paths. Files in `public/` (for example `/og.png`) are made absolute from the platform-approved published origin; full `https://` URLs are used as they are.

## Coding Best Practices

- **One module, one responsibility**; high cohesion, low coupling.
- **Naming:** `PascalCase` components, `camelCase` hooks/utilities, kebab-case route folders.
- **Keep pages server-rendered:** visible text must be in initial HTML, prerendered in static mode or rendered per request for an explicit public SSR route; never fetch page copy only in `useEffect`.
- **Document** complex logic with short comments.
