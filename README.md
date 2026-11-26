# Welcome to your Enter project

[![Built with enter.pro](https://img.shields.io/badge/Build%20with-Enter.pro-FC5776?style=for-the-badge&labelColor=1F1F1F)](https://enter.pro)

*Automatically synced with your [enter.pro](https://enter.pro) workspace* 

---

## Overview

This repository is automatically linked to your app on [enter.pro](https://enter.pro).  
Every change you make in Enter will be reflected here — and any updates you push to this repo will sync back seamlessly.  

Enter.pro helps you **build, edit, and deploy full-stack web apps by prompting**.  
Just describe what you want — Enter turns ideas into production-ready code.

---

## Project URLs

**Live app:** https://<project-id>-latest.preview.enter.pro  
**Edit & build in Enter:** https://enter.pro/project/<project-id>


---

## Continue building

Keep developing your app directly in [Enter.pro](https://enter.pro/project/<project-id>).  
Prompt new features, refine the UI, or connect integrations — all changes are versioned and synced automatically to GitHub.

---

## Upgrading an existing Vite project

Request the upgrade through ordinary Chat and follow the [migration skill](.enter/skills/enter-seo-prerender-migrate.md). It preserves existing URLs, data and access rules and requires an accessible, version-identified template reference before copying platform tooling. Existing protected bootstrap files stay unchanged; inactive legacy entry points can be excluded by exact path after Next.js takes over. The same build, type/lint and page-response checks still apply. Record the current published revision and recovery path before migrating. Verify each intentionally public client setting and the original data service in preview. The Chat flow does not create a separate migration or rollback transaction.

## Local development

Prefer to work locally? You can clone this repo and start developing right away:

```bash
# Step 1: Clone your project repository
git clone <YOUR_GIT_URL>

# Step 2: Navigate into the project folder
cd <YOUR_PROJECT_NAME>

# Step 3: Install all dependencies
pnpm install

# Step 4: Start the local development server (http://localhost:8080)
pnpm dev
```

Push your commits — Enter.pro will automatically detect and sync your latest changes.

| Command | What it does |
|---|---|
| `pnpm dev` | Next.js dev server (Turbopack); port from `ENTER_DEV_PORT`, default 8080 |
| `pnpm build` | Preview build in the selected render mode (static by default); noindex and editor annotations |
| `pnpm build:prod` | Production build in the selected render mode + SEO report; server publishing requires platform qualification |
| `pnpm build:static` / `pnpm build:server` | Assert the selected policy mode, then build; these commands do not override policy |
| `pnpm render:check` | Validate `enter.render.json`; an absent file keeps legacy static export |
| `pnpm artifact:check` | Verify generated files, descriptor and requested/observed route agreement |
| `pnpm preview:server` | Serve the built Worker locally on `127.0.0.1:8787` (`--port=8787`); no cloud writes |
| `pnpm seo:runtime` | Bounded document/link-preview HTML checks against explicitly selected public local Worker URLs |
| `node enter/runtime-package.mjs --output=.enter-runtime/package.json` | Package a built server with isolated Wrangler dry-run for trusted-host validation; no cloud writes |
| `node enter/runtime-seo-run.mjs` | Start an isolated local workerd, scan known public samples, write `reports/seo/report.json`, then stop its own process tree |
| `pnpm preview` | Serve `dist/` locally |
| `pnpm seo:check` | Engineering artifact checks, or an explicit unassessed server report; enter-seo score stays unassessed until the real engines run (`--json`, `--strict`, `--out=<file>`, `--rules=<ids>`) |
| `pnpm seo:audit` | Real Lighthouse desktop + SEOmator 3.0.1 audit of each policy-eligible HTML page in the exact local `dist/`; writes per-route results into `reports/seo/report.json` |
| `pnpm seo:verify` | Production-mode build with a placeholder origin when the platform injects none, then the SEO checks: the way to confirm a fix (`--rules=<ids>`, `--strict`) |
| `pnpm check:browser` | Load non-entry pages of `dist/` in headless Chrome: axe-core accessibility, hydration and runtime errors; lab LCP/CLS/blocking time on up to three representative pages under Lighthouse mobile throttling (Slow 4G, 4x CPU). Merged into `reports/seo/report.json` or `--report=<file>` (needs Node 22+ and Chrome/Chromium; `CHROME_PATH` overrides discovery). Page code can reach only the served `dist/` (owned loopback proxy; no DNS, other hosts or other loopback ports) |
| `pnpm check:site` | `pnpm seo:verify`, then engineering `check:browser`, then measured enter-seo `seo:audit` |
| `pnpm check` | Lint, type-check and unit tests |

Lint checks the active application source and excludes migration snapshots under `.enter/migration/`. React Hooks overrides use the same file types as the Next.js plugin registration; ordinary CommonJS files remain subject to their applicable lint rules.

The CDP helper's `launchChrome()` keeps its endpoint string API and owns only its spawned process and disposable profile. Callers must await `close()`: it waits for process and stdio closure before deleting that profile, with a five-second cleanup deadline and explicit errors. Repeated closes share the same result; shared browsers are never selected for cleanup.

---

## How pages are built

By default the template is a Next.js App Router site exported as static files (`output: "export"`). An absent `enter.render.json` preserves that behavior:

The formal `pnpm build` pipeline writes `adapter: "next-export"` in its schema-1 static descriptor after the Next.js compiler succeeds and postbuild verifies the fresh export. Plain `enter/postbuild.mjs` use does not infer that producer identity from a legacy HTML/SPA shell. Older static descriptors may omit `adapter`; server descriptors retain their existing OpenNext identity. Platform routing decisions also require validation and the exact uploaded build receipt.

- New sites start with one language and serve the actual homepage at `/` (`dist/index.html`), not a language redirect. Other default-locale pages also use unprefixed URLs (e.g. `/about/`). Sites migrating existing slashless URLs can set `trailingSlash: false` in their wrapped Next config.
- Static pages have their own title, description, canonical URL, Open Graph/Twitter card and JSON-LD. Hreflang alternates are emitted for explicitly configured, indexable language versions only. Adding a language does not move the default content away from `/`.
- `dist/404.html` answers unknown URLs with a real 404.
- `enter/postbuild.mjs` moves the export from `out/` to `dist/`, writes a Markdown twin beside every indexable page (e.g. `/index.md` for `/`, linked with `rel="alternate" type="text/markdown"`; noindex pages get none), writes `llms.txt` when enabled, appends `Content-Signal` / `X-Robots-Tag` rules to `dist/_headers`, places `enter/head-snippets.html` (raw HTML the platform writes, for example a GSC verification META) before `</head>` in every exported document, and writes `reports/seo/report.json`.

### Environments

| `ENTER_SITE_ENV` | Set by | Indexing | Editor annotations |
|---|---|---|---|
| `development` | `pnpm dev` | noindex | yes |
| `preview` | `pnpm build` | noindex, `robots.txt` disallows all, `X-Robots-Tag: noindex` | yes |
| `production` | `pnpm build:prod` | follows `seo.config.json` | no |

For a public route, the SEO panel's explicit `route_overrides.<route-id>.<lang>.indexing` setting takes precedence over the route's indexing default. `inherit` or an omitted override uses that default. Metadata, hreflang and sitemap eligibility resolve the same setting, so enabling one language does not enable the other languages. Preview/development builds, a site-wide `noindex`, an unknown origin, restricted access and restrictive render policy still prevent indexing. Apply panel edits through Enter, rebuild and publish before expecting the public site's output to change.

The site origin used for canonical URLs, hreflang and the sitemap comes from `ENTER_SITE_ORIGIN` (injected by the Enter publish pipeline and SEO scans with the site's primary domain: a connected custom domain, otherwise `https://{project-id}.prod.enter.pro`), then `seo.config.json` → `site.origin`, then the `pnpm seo:verify` placeholder `https://verify.enter.invalid`, then the default Enter domain. A production build that resolves no origin fails before compiling instead of publishing the site noindex, unless `seo.config.json` sets `"indexing": "noindex"`. One implementation, `enter/lib/site-env.mjs`, serves the Next.js build and the artifact tools.

## Local fonts

Font files belong to the project so production, preview and audit builds do not fetch Google Fonts. Use `next/font/local` with committed, licensed assets. The optional `src/lib/fonts.ts` pairing provides IBM Plex Sans weights 400/500/600 and IBM Plex Mono weights 400/500, `display: "swap"`, and the existing `--font-sans` / `--font-mono` variables. Import `fontVariables` into a layout only when its styles use that pairing; the template's default typography is unchanged. These Latin WOFF2 files come from Fontsource packages `@fontsource/ibm-plex-sans@5.3.0` and `@fontsource/ibm-plex-mono@5.3.0`; their SIL Open Font Licenses are retained beside the files. Other required languages, weights and families need their corresponding licensed assets.

The pinned Next 16.4 Google-font loaders can fail when Google intermittently serves extensionless `/l/font?kit=…&skey=…&v=…` URLs ([upstream issue](https://github.com/vercel/next.js/issues/99114)). Both Turbopack and Webpack are affected. Repair an existing site's font module with local files while preserving its actual family, weights, CSS variables and layout; do not drop its typography or switch compilers. Copy the module and its `src/assets/fonts/ibm-plex/` assets together when using this pairing in an older project. A template update alone does not rewrite existing project source.

`node --test enter/test/font-build.test.mjs` exercises the real Next compiler with a fixed adverse Google CSS response, then verifies the local-font replacement exports successfully without Google font requests.

## User-owned GA4 collection

The canonical layouts include an optional, consent-owned GA4 adapter. Configure root `enter.ga4.json` only from the user's selected Connector web stream and the exact current published hostname. Its defaults are `null`; no Google tag, measurement, marker or consent UI is enabled until configured. Enter Analytics remains independent.

The reusable source in `src/lib/measurement/` and `src/components/measurement/` supplies a shared asynchronous Google tag loader, real accept/refuse/revise preferences when the site has no consent manager, an existing-manager callback interface, SPA pageviews, bounded custom events, revocation and lifecycle cleanup. No Google script loads before analytics consent. The public `enter-ga4-installation` META carries only version, measurement ID and hostname for host publication readback; it never proves event delivery. Preserve GSC verification snippets and sitemap.

See the [installation contract, existing-site migration and acceptance instructions](src/lib/measurement/README.md). A migration reuses the existing manager/loader and removes duplicate pageview owners; GA4's separate automatic browser-history page measurement must be disabled for this manual SPA owner. Run `pnpm typecheck` and `pnpm build`. The GA4 installation tests live in the code_template repository and are not shipped to generated projects. All installation fixtures are offline; real exact-host/stream ingestion remains a separate authorized acceptance step.

The installation test follows the application's active Next.js root layouts, including unprefixed migrations and separate route-group roots. Each root retains its GA4 head/client binding; at least one active application root retains Enter Analytics. The language-entry exception remains unchanged. Next.js private `_` folders and retired source outside the selected app tree are not routes.

## SEO page identity and live check receipts

A route may declare a human-readable `name` in `src/seo/routes.ts`. `buildPageMetadata` emits it as `enter-page-name`; static and runtime reports return the observed value as `page_name`. The registered name is independent of the editable title and URL. Older pages without this marker remain unknown rather than borrowing a title or guessing a name from a path.

The report field `pages[].og_site_name` comes from that route’s HTML `og:site_name` tag in both static and runtime scans. A missing tag is recorded as `null`. Older reports may omit the field.

When the host supplies `ENTER_SEO_PROGRESS_FILE=.enter-seo-progress-{scan_id}.json`, `ENTER_SEO_SCAN_ID` and an exact 40-character `ENTER_SEO_COMMIT`, actual static, browser and runtime invocations atomically update a bounded progress snapshot. Frames carry schema version 1, the same scan/commit, stage, monotonically increasing sequence, actual counts, check receipts and observed issues. No timer produces results. Skipped and unassessed invocations never count as passed. Browser collection resumes the same static journal; runtime collection retains its own public-sample scope and null global score. Live excerpts are capped at 256 KiB and 256 records per collection with explicit truncation; the final report remains complete and separate. Paths are contained, regular and symlink-free. Without this opt-in, existing CLI behavior is unchanged.

The host may supply `ENTER_SEO_DEFAULT_DOMAIN=1` only after identifying its exact configured default project hostname. The existing `site.origin.fallback` finding remains an engineering warning and exposes a manual `domain_settings` action. It does not change the enter-seo score. Publication and website access observations do not change scoring. A missing domain observation does not imply a custom or default domain.

## Deliberate server rendering

`enter.render.json` is a requested strategy, separate from the observed `enter.artifact.json` build contract. It does not authorize private data access, supply credentials/bindings or enable a provider deployment. Use static deployment when all pages use SSG or CSR. A server build requires at least one declared SSR page, and each SSR page emitted by the compiler must match its own declaration. Keep `withEnter` and the platform build scripts. **The initial SSR pilot is limited to anonymous requests for public data.** Authenticated SSR is not qualified: declaring `access: "authenticated"` does not create a session, validate an identity or authorize a data read. Browser-held Supabase sessions are not automatically available to a server request, and Enter editor/Auth0 login is not a generated site's user identity. A separately verified site authentication/session and data-authorization design is required before rendering user-specific data on the server.

The following mixed policy illustrates rendering and indexing declarations; the example admin shell implements no login or authenticated SSR:

```json
{
  "schema_version": 1,
  "deployment": "server",
  "visibility": "mixed",
  "seo": true,
  "reason": "New products need fresh HTML and metadata; admin data is private.",
  "routes": [
    { "path": "/", "rendering": "ssg", "seo": true, "access": "public", "freshness": { "mode": "build" }, "reason": "Static home." },
    { "path": "/products/[id]/", "rendering": "ssr", "seo": true, "access": "public", "freshness": { "mode": "request" }, "reason": "Request-time public products with no-store data." },
    { "path": "/admin/", "rendering": "ssr", "seo": false, "access": "authenticated", "freshness": { "mode": "request" }, "reason": "Declared private shell with browser interactions; this local fixture implements no session or authorization." }
  ]
}
```

A multilingual project must list its own emitted routes, including locale patterns such as `/[lang]/products/[id]/`. Use `pnpm render:check`, then `pnpm build` and `pnpm artifact:check`. The schema is [enter/render.schema.json](enter/render.schema.json); the CLI also validates cross-field constraints and UTF-8 byte limits. Every listed field is required except `max_age_seconds`. Unknown fields (including `$schema`), duplicate JSON keys, invalid UTF-8, empty files/routes, duplicate equivalent paths, URLs, query/hash, traversal, incompatible visibility/access/SEO, authenticated SSG and static SSR are rejected. Policies and artifact descriptors fit 1 MiB with at most 1024 routes; policy route paths fit 2048 UTF-8 bytes and reasons fit 4096 UTF-8 bytes, matching host admission. `ssg/build`, `ssr/request`, `csr/client` must agree. `revalidate` is recognized but unsupported; `max_age_seconds` must be absent in this pilot.

SSG is a compiler rendering fact, not a promise to bypass the user Worker. Inspect the adapter's generated cache/asset paths and routing configuration, and verify actual invocations separately from origin reads. Server builds use the official read-only ASSETS incremental cache, populated by server postbuild before descriptor emission. R2, writable caches and ISR are not enabled.

Server mode uses the actual Next 16.4.5 compiler and frozen OpenNext 1.20.13 adapter with the platform's `enter/server/open-next.config.ts` and `enter/server/wrangler.jsonc`, which a server build places at the project root when the project has none. It emits `.open-next/worker.js`, `.open-next/assets`, and the unchanged schema-version-1 server descriptor. The compiler tracing root follows OpenNext's package-manager root, preserving the annotation loader. The descriptor's routes come from Next's app/prerender manifests; request-time shells remain SSR even when their children use `use client`. Requested CSR can match a static SSG shell, while requested SSG/SSR must match their observed facts. A static policy emits route facts too; legacy static output keeps `{ "schema_version": 1, "kind": "static", "assets": "dist" }`. Failed builds remove stale descriptors before compiling.

Use `force-dynamic` and `fetch(..., { cache: "no-store" })` for fresh routes. Share request-local data between body and metadata; resolve missing records before streaming to preserve HTTP 404. The server wrapper blocks metadata streaming for HTML clients, adds preview/private noindex headers, private/no-store response policy for dynamic/private HTML, RSC and API responses, `Content-Signal` and optional `enter/head-snippets.html` injection. It does not implement authentication. Existing metadata and sitemap resolution honor restrictive render policy. Build-only registry `entries()` remains separate; newly reachable server records enter the sitemap only through an explicitly wired public source. Server output advertises no Markdown twins until runtime Markdown generation is implemented. Public sitemap enumeration can use the bounded anonymous source contract below; URLs outside those explicitly known sources remain unknown.

Server builds deliberately write `score.total: null` and unknown coverage, even when an old `dist/` exists. `pnpm seo:check --strict` (or `--rules`) fails that unassessed state, and static browser checks reject server artifacts. To assess actual response metadata, start `pnpm preview:server`, then run:

```sh
pnpm seo:runtime --url=http://127.0.0.1:8787 --source=local-workerd --paths=/products/public-id/ --strict
# Or use a contained local JSON file: {"paths":["/products/public-id/"]}
pnpm seo:runtime --url=http://127.0.0.1:8787 --source=local-workerd --paths-file=public-samples.json --json
```

The collector requests only explicit concrete paths allowed by every matching public SEO policy route. It excludes private/unlisted paths before making requests, sends no credentials, rejects redirects, accepts loopback HTTP only, and never crawls or fetches the configured production origin. Limits: 16 paths, 32 requests (document and Twitterbot link-preview), 1 MiB per response, 16 MiB total, 5 seconds per request and 30 seconds total. It reuses metadata, document and JSON-LD rules; missing social preview metadata and failed/oversized/non-HTML responses are actionable errors. Reports contain response hashes and metadata rather than raw HTML snapshots.

`reports/seo/runtime-report.json` records the build ID, descriptor/policy digests, exact local source, timestamp, agents, samples, failures and unknown coverage. `--strict` checks sampled responses, `--rules=<ids>` checks specific issues, and `--require-complete` also fails incomplete coverage. The global score stays null: samples do not establish all dynamic URLs, sitemap completeness, browser hydration, Markdown coverage or production CDN behavior. Agent instructions live in [.enter/skills/enter-render-policy.md](.enter/skills/enter-render-policy.md).

### Trusted-host runtime package

Build before packaging. For a release, the host chooses an opaque release ID **before** the server build and supplies both values:

```sh
ENTER_RELEASE_ID=r0123456789abcdef0123456789abcdef \
ENTER_ASSET_PREFIX=/_enter/assets/r0123456789abcdef0123456789abcdef \
ENTER_SITE_ENV=preview pnpm build:server
node enter/runtime-package.mjs --output=.enter-runtime/package.json
```

`withEnter` applies the exact `assetPrefix` in server mode, overriding a project prefix. IDs accept 1–128 ASCII letters, digits, underscores and hyphens, starting with a letter or digit. Supplying only one variable, a URL, traversal or a different prefix fails. Static mode ignores these variables and keeps its existing configuration. Local server builds may omit both. Server postbuild records the build-time identity in `.open-next/enter-runtime.json`; packaging verifies it against `.next/BUILD_ID` and Next's compiled configuration instead of taking release identity from the packaging process environment.

Local Wrangler processes receive a private writable `HOME` inside their owned job directory, alongside isolated XDG config/cache paths. They inherit no user home, provider credentials or project dotenv configuration. The job and its home are removed together on completion, failure or cancellation.

The UTF-8 JSON file, including its final newline, is at most **64 MiB**. The output is a regular contained `.enter-runtime/*.json` file, written atomically. The schema is:

```json
{
  "schema_version": 1,
  "main_module": "worker.js",
  "modules": [{ "name": "worker.js", "content_type": "application/javascript+module", "content_base64": "..." }],
  "assets": [{ "path": "/_next/static/chunks/example.js", "content_type": "application/javascript", "content_base64": "..." }],
  "build_id": "compiled-next-build-id",
  "release_id": "r0123456789abcdef0123456789abcdef",
  "asset_prefix": "/_enter/assets/r0123456789abcdef0123456789abcdef",
  "public_asset_paths": ["/_next/static/chunks/example.js"],
  "artifact_sha256": "64-lowercase-hex-digest"
}
```

`release_id` and `asset_prefix` are null for an unprefixed local build. `main_module` names an entry in `modules`. Module names are safe relative paths; asset paths have one leading `/`. Members are sorted by UTF-8 byte order. Duplicate decoded names, traversal, ambiguous percent encoding, symlinks and non-regular members are rejected; source maps are omitted. The complete ASSETS tree is preserved, including `cdn-cgi/_next_cache/<build-id>/.../$/...cache` with its literal dollar separator. Cache files are not public retained-release asset URLs.

`artifact_sha256` is SHA-256 over the UTF-8 compact `JSON.stringify` of these fields in this exact order, excluding the digest itself: `schema_version`, `main_module`, `modules`, `assets`, `build_id`, `release_id`, `asset_prefix`, `public_asset_paths`. Module objects have keys `name`, `content_type`, `content_base64`; asset objects have keys `path`, `content_type`, `content_base64`. It binds content, MIME types and release identity. It is separate from the raw descriptor digest retained by runtime SEO.

The packager invokes pinned Wrangler 4.152.0 `deploy --dry-run` using a generated minimal config: entry, local name, compatibility date `2026-10-23`, and `nodejs_compat` only. It reads no project Wrangler config, dotenv, account, bindings or inherited network credentials. The actual main filename is verified from Wrangler's esbuild metafile. Its emitted README/maps are excluded; ES/CommonJS, wasm, text and binary module MIME types are supported when Wrangler emits them. Failed commands remove their temporary config/state and suppress generated-source diagnostics. Static artifacts are rejected before invoking Wrangler.

`public_asset_paths` contains unprefixed `/_next/static/*` resources and existing public files with supported asset extensions; it excludes HTML, RSC, cache, maps, robots/sitemap and the reserved cache namespace. A trusted dispatcher must allowlist a retained release's paths, strip `/_enter/assets/<releaseID>` and forward to that exact retained script. This preserves chunks referenced by old HTML/RSC across activation and rollback. The local scan emulates that asset routing for verification. The host must independently revalidate every path, byte, digest, size and MIME type, and supply its own metadata, bindings and provider configuration. A package is an input to admission, not deployment authorization.

### Isolated runtime SEO scan

```sh
node enter/runtime-seo-run.mjs
node enter/runtime-seo-run.mjs --paths=/products/public-id/ --strict --json
node enter/runtime-seo-run.mjs --paths-file=public-samples.json --out=reports/seo/platform-scan.json
```

The runner accepts no target URL, extra headers, credentials or provider-config override. It bundles the successful server artifact, copies its complete ASSETS payload into a disposable local snapshot, then starts Wrangler/workerd on a free `127.0.0.1` port. A unique readiness challenge verifies that the owned Worker is responding. Its only binding is local ASSETS; dotenv loading and inherited credentials are disabled. Startup is bounded to 30 seconds, dry-run bundling to 60 seconds, and collection to the 30 seconds, 256 concrete paths and 512 document/link-preview requests. Cancellation, startup errors and scan failures stop only its own process group and remove its temporary configs, state and snapshots.

Without explicit samples, selection uses concrete public SEO policy paths, compiler prerender URLs, and same-origin URLs in the **already-built** registry sitemap cache. This reuses the existing registry `entries()` enumeration without executing it again or querying a live dynamic URL source. All candidates still pass the public policy filter. The owned worker checks up to 256 unique concrete paths. Known paths beyond that bound appear in `coverage.unassessed_routes` and, when measured scoring is requested, in `route_audit_failures`. It does not expand unknown dynamic parameters or query private pages. Missing dynamic enumeration and unvisited URLs remain unknown. Explicit samples use the existing `{ "paths": ["/public/path/"] }` file format, contained within the project and at most 64 KiB.

The default output is the usual `reports/seo/report.json`. `--out` selects another safe project-relative regular file, rejecting symlink ancestors. The report preserves `scope: "runtime"`, `score.total: null`, `pages`, `summary`, issues and response samples. Successful document samples produce `coverage.status: "partial"`, positive `checked_pages`, `coverage_complete: false` and `target_pages: null`. `known_routes` counts public policy patterns, `sampled_urls` lists checked document paths, and `limitations` mirrors the unassessed checks. Provenance includes the Next build ID, optional release ID/prefix, raw descriptor and policy SHA-256, package digest, loopback target, agents, compatibility settings and sample-inventory digest. These are observations about finite public samples; there is no global score or full dynamic URL claim.

Exit 0 means collection completed; SEO findings are retained. `--strict` and `--rules` can fail sampled findings with exit 1, and transport/HTTP failures or zero checked documents always fail with exit 1. `--require-complete` fails because this pilot is partial. Invalid configuration, startup/readiness failures and collector exceptions use exit 2. Only missing/unsupported local tooling or a policy with no known public samples uses exit 3 with a final stderr JSON object `{ "status": "unavailable", "code": "RUNTIME_UNAVAILABLE", "reason": "..." }`; it never converts a real scan failure into unavailable. Platform scans should use a unique `--out` path and ingest it only after checking the exit status and provenance.

The installed Wrangler pin currently resolves workerd `1.20261019.1`, whose advertised supported compatibility date is `2026-10-19`. Configs still request the required `2026-10-23`; local workerd can fall back to its supported date. Reports record both the requested date and actual tool version/supported date. Local success therefore does not qualify every host compatibility-date behavior.

Authenticated SSR, ISR, writable caches, complete dynamic sitemap discovery, browser hydration and hosted WfP behavior remain separate qualification work.

### Public request-time sitemap sources

The canonical `src/app/sitemap.ts` preserves the static registry `entries()` loop for static exports. In server mode only, the inlined `ENTER_RENDER_DEPLOYMENT` branch calls Next `headers()` before enumeration. The pinned compiler accepts `revalidate = false` with that conditional dynamic signal: the static export still prerenders `/sitemap.xml`, while a server build must report it as request-time and omit it from the prerender cache. This is not timed revalidation or ISR. Preview/non-indexable builds return an empty sitemap without querying a data source.

Dynamic public routes opt in through `RouteDefinition.publicSource`. For example, an Agent wiring an existing anonymous business catalogue can add:

```ts
{
  id: "product",
  path: "/products/[id]",
  access: "public",
  entries: () => [], // No build-time snapshot for this force-dynamic SSR route.
  publicSource: {
    id: "known-public-products",
    access: "public",
    freshness: "request",
    origin: "https://public-data.example.com", // explicitly approved data origin
    path: "/public/products",
    entries(value) {
      // Validate the real API shape and select public rows here.
      const products = value as { id: string; public: boolean }[];
      return products.filter(product => product.public).map(product => ({ params: { id: product.id } }));
    },
  },
}
```

The source returns known **route parameters**, never arbitrary canonical URLs. For `/docs/[[...slug]]`, a row with `params: {}` or `params: { slug: "" }` lists the parent, and `params: { slug: "guides/start" }` lists the nested path. A required catch-all needs at least one segment. The sitemap uses the configured site origin, language registry, render policy and indexing overrides when resolving those params. Keep the detail page and its metadata on the same public source/identifier and `cache: "no-store"` semantics; return a real 404 after deletion. Do not derive either approved origin from incoming Host/forwarded headers. The runtime helper rejects foreign canonical origins, credentials, redirects, traversal, mismatched params and duplicate URLs. Restricted/noindex/policy-private routes are filtered before source reads, and every returned URL is filtered again. A dynamic route without `publicSource` is omitted from the server sitemap rather than executing its build-only `entries()` hook. Keep `entries()` as the static/export/editor snapshot (`() => []` for an SSR-only route), keep the page `force-dynamic`, and use `no-store` detail reads; adding `publicSource` does not turn an SSG page into SSR.

`src/seo/public-sitemap.ts` permits at most 8 sources, 128 entries per source and 512 output URLs, with a 1 MiB JSON response limit, 3 seconds per source and 10 seconds overall. Fetches are anonymous GETs with credentials omitted, no-store and redirects disabled. Source failures fail the request instead of silently advertising a stale list; caps are recorded as truncation. The result's coverage is always `partial`/`complete: false`, including when the current list happens to fit. This contract supplies bounded known URLs; it does not claim global dynamic discovery. Approve and implement pagination or a larger source separately if required.


## SEO configuration

- **`src/seo/routes.ts`** — registry of public pages (stable `id`, `path`, optional `access`, `indexing`, `entries()` for dynamic paths). Drives `generateStaticParams`, the sitemap and robots.
- **`seo.config.json`** — site identity (`name`, `default_title`, `title_template`, `description`, `default_social_image`, `logo`, `same_as`, per-locale `locales`), site `indexing`, AI preferences (`ai.search`, `ai.ai_input`, `ai.ai_train`, `ai.llms_txt`) and `route_overrides.{routeId}.{lang}` written by the Enter SEO panel.
- Metadata precedence: route override → page defaults from `generateMetadata` → site defaults. Indexing is a strict AND of: production build, known origin, site `indexing`, public route, no `noindex` override. The `[lang]` layout publishes `index` whenever the site is indexable, so a page that skips registration is indexable but has no canonical and is out of the sitemap; `buildPageMetadata` supplies both for every registered page.
- The engineering checks live in `enter/lib/seo/`: `catalogue.mjs` (rule ids and levels), `checks/` (one module per concern, registered in `checks/index.mjs`) and `report.mjs`. The displayed score comes from Lighthouse and SEOmator measurements processed by `audit.mjs`. Engineering findings record rule outcomes and determine the engineering gates.
- AI crawlers: `robots.txt` lets search crawlers (OAI-SearchBot, Claude-SearchBot, PerplexityBot) and user-triggered fetchers follow `ai.search` / `ai.ai_input`; training crawlers (GPTBot, ClaudeBot, Google-Extended, …) follow `ai.ai_train` (off by default).
- Missing `seo.*` dictionary keys fail at render/build time instead of rendering the key. After export, raw translation keys in titles, descriptions, Open Graph/Twitter metadata or h1 fail every preview/production build with `content.untranslated_key` (the report is retained). `node enter/metadata-check.mjs --dist=<output>` runs the same mandatory rule against an existing artifact without rebuilding; the platform uses it for older projects too. Add real per-page copy to `public/locales/{code}.json` and keep it when rewriting the dictionary.
- Agent rules for keeping SEO healthy live in `.enter/skills/enter-seo-*.md`.

Reports include `files.sitemap` and `files.robots` observed from the exact built assets directory, never from the configured public origin. Each observation has `name`, `present`, original `bytes`, `truncated`, and `content` (null when missing). Content is a valid UTF-8 prefix capped at 256 KiB per file; a missing file, empty file and truncated file are distinct. Symlinks, non-regular files, invalid UTF-8 and changes during reading fail collection. Server runtime endpoints can exist without a matching static asset; these fields do not claim a public HTTP result. Page `og_title` and `og_description` come from the actual HTML independently of the search title/description and are null when absent.

`checks[]` records registered check invocations, including `check_id`, `name`, `source` (static/browser/runtime), `scope`, `page`, optional runtime `agent`, `category`, `owner`, declared `rule_ids`, emitted `issue_rule_ids`, `status`, and optional `reason`. A completed applicable invocation is `passed` or `issues`; an explicit skip is `not_applicable`; unexecuted or insufficient observations are `unassessed`. Declared rule IDs are possible diagnostics, not claims that every conditional sub-rule ran. A throwing check fails collection. Static reports retain unassessed browser checks until an actual browser run; incomplete axe results, unselected lab samples and missing performance observers cannot pass. Runtime checks remain finite per-agent samples with a null global score.

### enter-seo measured scoring

`pnpm seo:audit` executes pinned **Lighthouse 12.8.2** and **@seomator/seo-audit 3.0.1**, using an existing Chrome/Chromium. Package metadata confirms Lighthouse requires Node >=18.16; the locked `better-sqlite3` 12.11.1 dependency supports Node 20, 22, 23, 24, 25 and 26. The template uses Node >=20.9; the separate CDP engineering browser checks require Node 22+. Install with `pnpm install --frozen-lockfile`; the runner never downloads tools or browsers and never invokes `npx`. It resolves absolute trusted `ENTER_LIGHTHOUSE_BIN` / `ENTER_SEOMATOR_BIN` overrides, then pinned image-global `lighthouse` / `seomator` on PATH, and finally this checker's own anchored packages for local development. It checks exact package versions and never falls back to an ancestor old project's `node_modules` or project bin wrappers. Missing tools, mismatched versions or Chrome produce typed actionable engine states. OpenSSL 3+ is also required for logical HTTPS mapping; it creates a short-lived owned certificate/key that are deleted after the run. Chrome discovery uses `CHROME_PATH`, PATH, then an existing Playwright cache. Puppeteer/Playwright download suppression and the selected Chrome path apply only to each engine child.

```sh
# Inspect existing Chrome without downloading anything.
node --input-type=module -e "import {findChrome} from './enter/lib/cdp.mjs'; console.log(findChrome())"
# The trusted host injects the project's verified HTTPS origin into both build and audit.
# For an authorized local synthetic fixture, use that fixture's exact logical origin.
export ENTER_SITE_ORIGIN=https://your-host-verified-project.example
pnpm seo:verify
CHROME_PATH=/path/to/existing/chrome pnpm seo:audit --progress
# Complete engineering and measured checks together:
pnpm check:site
# Server: both engines run while this runner's owned workerd is still alive.
node enter/runtime-seo-run.mjs --paths=/en/public-page/ --audit --browser-timeout-ms=180000 --progress
# Trusted host, frozen static project (the runner owns the dist HTTP listener):
node enter/enter-seo-run.mjs --project-root=/workspace/frozen-project --commit=<40-hex-revision> --report=reports/seo/report.json --out=reports/seo/report.json --output-dir=reports/seo/enter-seo --timeout-ms=180000 --progress
```

The pure conversion is ported from Concat commit `8bf9a6584156bb8ed6906690d0c9d34e4bc45fbc`: aggregate SEOmator `core/content/schema/links` rule counts using **(pass - error) / (pass + warning + error)**, round to four decimals as Python does, replace **only** Lighthouse's SEO category, merge up to **40 errors/warnings + 50 passes**, then apply `filter_pc_to_clear.py` semantics. The other three category scores and findings remain Lighthouse measurements. Clear scores clamp to 0..100 and round half-up; audit statuses are `passed` >=90, `warning` >=60, otherwise `issue`. Zero applicable SEO rules are unassessed. No synthesized average or engineering cap is displayed.

The scanner measures every eligible concrete HTML route independently, including the static entry page and each locale. One static listener or local workerd serves the entire scan. Each route gets its own two engine processes and raw report directory. A redirect to another page leaves the requested route's desktop score unassessed. The shared route measurement budget is 600 seconds by default; `ENTER_SEO_ROUTE_BUDGET_MS` accepts 1000–600000 milliseconds. The per-engine timeout is further limited to the remaining scan time. The host can shorten the scan with an absolute `ENTER_SEO_ROUTE_DEADLINE_MS` Unix timestamp in milliseconds to leave time for report collection.

`report.route_audits` contains the v2 result for each route the engines attempted, including typed failures without scores. `report.route_audit_failures` lists concrete paths and reasons when a result could not be included, for example a failed document request or a scan budget limit. The two lists have disjoint paths. The scan report is bounded to 16 MiB. `report.audit` points to the first complete route result, or the first partial result with measurements, or the first typed failure. The static scanner tries non-entry pages before the entry page to preserve the existing representative. Each route keeps its own scores, findings, provenance and URL coverage. Unicode inventory paths such as `/关于/` use their exact canonical UTF-8 percent encoding in the engine URL. Case, trailing slashes and Unicode normalization are preserved.

The enter-seo `report.audit` contract is `{schema_version:2,engine:'enter-seo',method:'enter-seo-lighthouse-seomator-v1',reference_commit,scope:'url',device:'desktop',url,generated_at,engines,dimensions,provenance}`. Previous audit versions cannot be loaded. Generate a new audit from the current build. Use `--report` to include the current build’s engineering checks when measuring it. Dimensions have `id` (`seo`, `performance`, `best-practices`, `accessibility`), `title`, integer `score`, and `issues[]` with `id/title/status/score` and optional description. `engines.{lighthouse,seomator}` records `version`, `status` (`completed`, `failed`, `unavailable`, `timeout`), optional error `code/message`, and exit code. SEOmator exit 1 with a valid report represents measured findings, not a failed execution. `audit.status` is `completed`, `partial` or `failed`; scoring details retain original counts, categories used/missing and the exact formula.

Only successfully merged results from both engines with a matching host-verified HTTPS origin supply the public SEO dimension. Lighthouse-only results can retain the other three partial dimensions. Unknown category scores are omitted rather than invented. Static `score.total` aliases the measured SEO dimension; runtime `score.total` always stays null because a URL sample does not establish a global score. All four category weights are 100, with missing scores null and `evaluated:false`. Existing `pages/files/checks/issues/summary` remain engineering findings and are also explicitly named under `report.engineering`. `seo:check`, `seo:verify` and normal builds do not launch engines or fabricate a measured score. Existing metadata/build publication hard gates and engineering `--strict` / `--rules` checks remain independent; publishing uses the existing engineering gate.

The physical target is always an explicit exact numeric loopback HTTP origin and concrete path. Static audit starts its own frozen-dist listener. Runtime audit requires an actually checked public policy sample from the current owned workerd. No caller-provided arbitrary logical URL is accepted. A logical HTTPS origin is used only when the trusted host's canonical `ENTER_SITE_ORIGIN` exactly matches this report's `site.origin` with `site.origin_source: "platform"`; configured-only origins, placeholders and missing/mismatched host context do not qualify. Both engines genuinely receive `https://<verified-host>/<actual-sampled-path>` before executing any rule. The HTML and scoring are unchanged. Relative links, canonical checks and HTTPS semantics therefore use the intended logical origin, not an artificial localhost URL. The owned runtime wrapper also gives the built Worker that logical request origin without changing its source or output HTML.

Every Node and Chrome request for that one logical origin is remapped to the owned loopback listener, with the exact logical Host and HTTPS forwarding metadata. The transport takes the destination from the verified listener and passes the requested path and query separately. OpenSSL generates an ephemeral certificate for an owned CONNECT/TLS shim; Chrome bypasses certificate errors only for that certificate's SPKI, within its isolated disposable browser. CONNECT accepts only the exact verified logical host/port. Foreign origins, foreign redirects, other loopback services, credentials and non-GET/HEAD methods are denied; browser DNS prefetch/background networking and non-proxied UDP are disabled. No public DNS/socket destination is selected from a logical URL. There is no Business Service proxy/upload endpoint or credential. The local certificate proves no public TLS property: `public_tls` and `public_cdn` remain explicitly `unassessed`, and this candidate-build measurement does not establish published TLS, CDN, third-party-resource or public network behavior.

If there is no verified origin, the engines can still run against the owned loopback URL and retain their original local-only `clear.json`. Those measurements have unassessed public SEO semantics: the emitted audit omits SEO, static `score.total` stays null, the other three measured Lighthouse dimensions remain available, and the report is explicitly partial. This avoids presenting transport-induced localhost/canonical penalties as a public SEO score.

Each v2 audit must record `logical_origin` (HTTPS origin or null), `transport_origin` (owned loopback origin), `network_mapping` (`verified-origin-to-owned-loopback-v1` or `exact-loopback-v1`), `logical_origin_source` (`host-site-origin` or `unassessed`), `public_tls: "unassessed"`, `public_cdn: "unassessed"`. The existing physical `transport: "exact-loopback"`, source, commit and artifact bindings remain. Raw Lighthouse requested/final/displayed URLs, SEOmator URL, merged PC URL, clear URL and `audit.url` all retain the same logical URL; no post-hoc JSON URL rewriting is used. Coverage lists that exact URL and stays partial. The engines run in isolated directories without project dotenv/config or inherited service credentials. Chromium requires a short Unix socket directory: for deeply nested working directories, set `ENTER_AUDIT_SCRATCH_ROOT=/workspace` to an existing short workspace directory. Owned listeners, processes, scratch and certificate/key files are cleaned on completion or cancellation.

Fresh per-run raw JSON reports stay beneath `reports/seo/enter-seo/run-<id>/`; `audit.provenance.raw_reports` records project-relative paths, bytes and SHA-256. The engine labels are `lighthouse`, `seomator` and `enter-seo` for merged files (32 MiB each, 64 MiB total; 16 KiB local per-engine logs). Provenance also binds `source_commit` and the exact artifact digest, and records transport limits. Screenshots stay in local raw reports, outside the public report contract. Failed attempts publish typed failure/partial results without reusing previous clear JSON or successful scores. The collection CLI exits 0 once it has persisted a valid typed report, including a failed/partial audit; the host inspects engine status, preserves last-good v2 data with its stale label and decides retries. Setup/invalid input/write failures exit 2.

In the code_template repository (these tests are not shipped to generated projects), `node --test "enter/test/audit-*.test.mjs"` verifies committed outputs generated by the original frozen Concat scripts, their source hashes, negative/null/zero counts, warning/pass conversion, 90/60 thresholds, 40/50 limits and original Lighthouse source preservation. With the read-only checkout available, `CONCAT_REFERENCE_ROOT=/workspace/engineering/concat node --test "enter/test/audit-*.test.mjs"` also directly executes those original Python scripts against the same fixtures; Python is a parity-test prerequisite only, not a runtime audit dependency. Invocation fixtures execute real bounded child processes and explicitly remain fixtures. Real-engine smoke should use a fully synthetic self-contained local page and inspect the current raw receipts; unit fixtures do not establish an engine run.


---

## i18n

New sites use English at `/` and on unprefixed inner pages. Change the content language or add translations only when the user explicitly requests them. If the requested application has one different language, replace the single manifest entry and dictionary, update `fallbackLng` and the site identity in `seo.config.json`, and keep `defaultLocaleAtRoot: true` and the same URLs. Translations are resolved on the server so initial HTML contains the actual copy.

### Source-of-truth files

- `i18n.config.json` — language manifest (`fallbackLng`, `defaultLocaleAtRoot`, `languages[].{code,label,detect,dir}`)
- `public/locales/{code}.json` — flat dotted-key translations, one file per language
- `src/i18n/util.ts` — manifest helpers (`fallbackLng`, `supportedLngs`, `languageOptions`, `normalizeLanguage`, `getLanguageDirection`)
- `src/i18n/server.ts` — `getT(lang)` / `getDictionary(lang)` for server components
- `src/i18n/provider.tsx` — client provider used by the application layouts
- `src/components/language-switcher.tsx` — shown only for multilingual sites; uses real `<a href hreflang>` links to the same page in every configured language
- `src/i18n/language-links.ts` — pure helpers that build those links from the current path

### Using translations

Server components:

```tsx
import { getT } from "@/i18n/server";
import { fallbackLng } from "@/i18n/util";

export default async function Page() {
  const t = await getT(fallbackLng);
  return <h1>{t("home.hero.title")}</h1>;
}
```

Client components keep using `useTranslation()` from `react-i18next`.

### Adding a language

Only add language versions the user requests. For this Next.js template, use its existing server dictionaries and layouts, not a Vite i18n installer.

1. Keep the default language and route tree unchanged. Add only the requested language to `i18n.config.json` and provide actual translated body and SEO copy in `public/locales/{code}.json`. Optionally add `site.locales.{code}` in `seo.config.json`.
2. Move the optional `[lang]` starter from `src/app/_locales/[lang]/` to `src/app/[lang]/`. Next ignores the private starter folder before opt-in. Its layout exports only the non-default languages. Keep equivalent route files for the site's translated pages and reuse the same page content and stable SEO IDs across languages.
3. Verify the original URLs, translated HTML and reciprocal language links, canonical URLs and sitemap with `pnpm seo:verify --strict`. Existing prefixed sites keep their URL scheme and layout during upgrades; an older manifest without `defaultLocaleAtRoot` retains prefixed URL resolution.

---

## Tech stack

This project uses:

- Next.js (App Router, static export, Turbopack)
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

---

## Deployment

To deploy, open your Enter.pro project and click "Publish"

Your app will automatically build and go live at your production URL.

---

✨ Keep prompting, keep building — Enter.pro handles the rest.

Server delivery requires anonymous request-time routes; authenticated SSR remains an admission error. `enter/preview-server.mjs` runs the validated artifact through an isolated Wrangler configuration, with worker-first routing and an explicit public asset inventory. Internal ASSETS cache files remain available to the Worker but are denied to external requests. A failed package attempt invalidates the requested output; consumers must not reuse a prior release package after failure. Runtime reports bind regular, contained descriptor/build/policy files and compare metadata across each user agent's complete sample set.
