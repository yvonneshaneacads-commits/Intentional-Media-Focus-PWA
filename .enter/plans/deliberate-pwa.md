# Deliberate — a "watch on purpose" PWA

## Outcome

A complete, installable Progressive Web App that replaces the YouTube feed with an intentional learning vault: curated channels, nested playlists, a time-locked schedule, a growth-vs-junk character that rewards discipline, a themed player (screen-off audio, loops, media keys), and a profile that themes itself from your uploaded icon. All data lives in the browser under a versioned key, so the app keeps working offline with no accounts and no paid services.

It also ships with one-command GitHub Pages publishing: a workflow that builds the static site for a `/<repo-name>/` subpath, a `.gitignore` that keeps build output out of git, and README steps for uploading and switching Pages on.

Working name: **Deliberate** — *Watch on purpose.* Name and copy are easy to change; no YouTube or other third-party branding appears in the UI.

## Important decisions before you approve

1. **Stack: this project's managed static stack, not Vite.** The workspace is an Enter-managed Next.js (App Router) project that already ships React 19, TypeScript, Tailwind and a shadcn/Radix kit, and its build/preview/publish pipeline plus checks are Next-based. Swapping in Vite would break the managed preview and publish path. The product outcome of your brief is unchanged: **100% static, entirely client-side, installable PWA, zero backend**.
2. **GitHub Pages is fully supported, with a subpath build.** A Pages build takes the repository name as a base path so JS chunks, CSS, icons, manifest, service worker and every in-app link resolve under `https://<user>.github.io/<repo-name>/`. The base path is empty for normal Enter previews, so nothing changes there. I cannot run the actual `git push`/deploy from this workspace; the workflow and README steps make that a one-time setup on your side.
3. **The app is deliberately `noindex`.** It is a personal vault with no public content, so search engines should not index it. This also means the Pages build needs no public domain/origin. Pages still carry real titles and descriptions.
4. **No cloud, no auth.** Nothing calls a backend. The storage layer is an adapter interface with a localStorage implementation and a documented seam for a future cloud adapter, so wiring sync later does not touch UI components.
5. **One language: English.**
6. **Demo content on first run.** An empty dashboard could not show the app honestly, so a clearly labelled starter vault (a few folders, channels, videos, one weekly block, a seeded character) ships with a one-tap **Reset to demo / Clear everything** in settings.

## GitHub publishing (effortless path)

- [ ] `.gitignore` keeps `node_modules`, `.next`, `dist`, `out`, `reports`, test/build scratch and local env files out of the repository, so a push uploads source only.
- [ ] A dedicated Pages build (`pnpm build:pages`) produces `dist/` with the repository subpath baked into assets, links, manifest, icons and the service worker, plus `.nojekyll`; without the variable it builds exactly as before for Enter's own preview/publish.
- [ ] `.github/workflows/deploy.yml` runs on every push to `main`, installs with the locked pnpm version on Node 22, builds the Pages output, and deploys it with GitHub's official Pages actions — the repo name is read automatically, so no file needs editing after a fork or rename (a user/organization site named `<name>.github.io` is the one documented exception).
- [ ] README gives the exact sequence: download the code from Enter, create a public repository, push (with copy-paste commands), set *Settings → Pages → Source: GitHub Actions*, wait for the green check, open the site, and install it to the home screen; plus targeted fixes for the realistic snags (private repo needs a paid plan for Pages, renamed repo needs a re-run, wrong repo-name site, stale service worker).
- [ ] The Pages build is verified locally by serving `dist/` under a temporary `/<repo-name>/` path and checking the start page, a nested route, a JS chunk, an icon, the manifest and the service worker all resolve.

## Pages and experience

Persistent app shell: mobile-first portrait layout with a bottom tab bar, a desktop sidebar, and a player dock that stays above the tabs and expands into a full "Now Playing" sheet.

- [ ] **Home dashboard** — profile banner and mantra, Focus Arc pill, today's schedule strip with countdown, character widget, pinned playlists, channel strip, 7-day ratio chart, recent merit log. **Edit Layout** mode shows/hides and reorders all six widgets, and the order persists.
- [ ] **Library (playlists vault)** — nested root/sub-folders (*Academics > CS & AI*), custom colour and emoji per folder, pinning, filters by intent, format and status, "Loop entire folder", and a multi-select queue builder that pulls items from several folders into one temporary session.
- [ ] **Channels** — add a channel by URL/handle with tags, notes and a default intent. A distraction-free channel drawer shows avatar, your notes, that creator's saved playlists and a chronological list of saved videos; every row offers Play now, Save to playlist, Schedule block. Public channel feeds are attempted and fall back to quick-add with a visible status instead of a silent failure.
- [ ] **Schedule** — hourly day timeline (04:00–23:00), weekly grid, and monthly overview with scheduled days and streak dots. Blocks carry title, target video/playlist, one-off date or weekly days, start/end time, focus objective, notification lead time and status; each block exports `.ics`.
- [ ] **Player** — distraction-free `youtube-nocookie` embed driven by the IFrame API with `rel=0`, `modestbranding=1`, `iv_load_policy=3`, `playsinline=1`; no feed, suggestions, end-screen grid or comments anywhere. Custom bar: play/pause, previous/next, single-video infinite loop, queue loop, shuffle, speed presets, sleep timer, and a live watch-time tracker.
- [ ] **Profile & settings** — editable banner, display name, mantra, Focus Arc; icon upload that becomes logo, header mark, companion avatar and notification badge; palette extraction with saturation/brightness sliders and reset; storage usage; full JSON backup and restore; notification permission; install help; demo/clear data.

## Storage and data model

- [ ] All state persisted under one versioned key, `app_state_v1`, via a `StorageAdapter` (load/save/subscribe/reset) with a localStorage implementation, safe fallback when storage is unavailable, quota guard, and a schema-version migration hook on load.
- [ ] Strictly typed entities exactly as specified: `IntentCategory`, `MediaItem`, `PlaylistFolder` (nested), `CuratedChannel`, `ScheduleBlock`, `CharacterStats`, `ThemeAndProfileConfig`, plus an app envelope (`version`, `updatedAt`) and queue/player state.
- [ ] Uploaded icon/banner images are resized to at most 512 px, compressed, and stored as data URLs; oversized payloads trigger a clear warning instead of a silent failure.
- [ ] Backup export downloads the whole state as JSON with a version stamp; import validates the file, migrates older versions and refuses malformed data with a readable error.

## Playback, watch tracking and screen-off audio

- [ ] URL parser handles watch links, `youtu.be`, playlist links, `@handle` and `/channel/` links; Shorts links are refused with an explanatory message stating the app's anti-Shorts rule.
- [ ] Watch time accrues only during active playback, committed per full minute, and feeds XP/HP, rolling 7-day ratios and the merit log.
- [ ] Media Session metadata and handlers (play, pause, previous, next, seek) reflect the current item, artwork and intent, so lock-screen and headset controls work.
- [ ] **Screen-off audio mode** swaps the embed for a native `<audio>` element fed by a configurable list of public Piped/Invidious endpoints, trying each in order and showing which one is live, with a clear failure state and a "back to video" action. This is best-effort by nature: those public instances can be slow or offline and some networks block them; the app says so plainly instead of pretending audio is available.

## Scheduling gate, merit loop and reminders

- [ ] Any library item tied to an upcoming block shows a **Scheduled for …** lock badge across the app. Before the window opens (10-minute early grace), clicking it opens a calm lock card with countdown, focus objective and **Reschedule block** — no early playback.
- [ ] Unscheduled items play freely at any time.
- [ ] Scheduled sessions that start in-window and reach 80% of the block's duration, or are marked complete, award **+50 merit XP**, `discipline +2`, `onScheduleStreak +1`, and unlock the **1.25×** watch-XP multiplier while the streak is 3+ days. Missing a block dims the streak with a gentle follow-up rather than a punishment wall.
- [ ] Consumption maths is fixed and visible in the UI: Growth **+2 XP/min** and passive HP regen, Neutral **+1 XP/min**, Junk **+0.5 XP/min and −1 HP/min**; levels cost `120 + (level−1)×60` XP. Focus and Clarity derive from the rolling 7-day ratio and on-schedule rate.
- [ ] Character companion is an illustrated SVG with three states — Energized/Ascendant (Growth ≥70% and on-schedule ≥70%), Steady/Balanced (Growth 45–69%), Brain-fogged/Sluggish (Junk >30% or missed schedules) — with distinct aura, posture, copy and HP effects.
- [ ] Pre-watch gatekeeper: for unscheduled items, a dismissible check-in shows today's exact Growth/Neutral/Junk minutes and the expected XP/HP impact, with **Proceed intentionally** and **Switch to growth queue** — never a dead end.
- [ ] A 30-second foreground scheduler fires browser notifications for upcoming blocks using the uploaded icon as badge; permission is requested only from settings, and the UI states that iOS requires the installed PWA for notifications.
- [ ] Every block exports a valid `.ics` with start/end, weekly recurrence and the block's lead-time alarm.

## Dynamic theme

- [ ] Canvas quantizer samples the uploaded image on a 64×64 grid, ignores transparent pixels, clusters colours (median cut), and derives background/surface/elevated, accent, and text tokens; backgrounds are softened and text is chosen by relative luminance so both pastel and neon icons keep AA contrast.
- [ ] Palette applies as CSS variables across shell and player, drives `<meta name="theme-color">`, and respects the saturation/brightness sliders plus reset to the default theme.

## PWA and offline

- [ ] Web manifest with standalone display, portrait orientation, relative start/scope, maskable 192/512 icons, apple-touch icon, and the iOS full-screen meta tags; icons are produced as real PNG files.
- [ ] Service worker precaches route shells and immutable assets relative to its own scope (so subpath hosting works), serves navigation network-first with an offline fallback and cached assets cache-first, and never intercepts non-GET or cross-origin requests.
- [ ] Install guidance for iOS Safari and Android Chrome in settings, plus a quiet install prompt where supported.

## Explicit exclusions

- No backend, database, authentication or cloud sync in this build; no payment or analytics activation.
- No YouTube Data API key, no third-party proxy services, no scraping beyond the public channel feed and configurable audio instances.
- No feed, recommendations, comments or Shorts anywhere in the product.
- No Vite rewrite, no additional languages, no second theme mode.

## Build order

App shell, storage adapter and seed data land first, followed by the dashboard and player so you get a real, judgeable preview early; then library, channels, schedule, character maths, profile/theming, and finally the PWA, notifications, `.ics`, backup, and the Pages workflow plus README.

## Verification

- [ ] Lint, type-check and unit tests pass, including tests for the URL/Shorts parser, palette contrast choice, schedule window/grace maths and XP/streak maths.
- [ ] Static export check passes with real per-route titles and descriptions, and no placeholder brand copy remains.
- [ ] The Pages build is exercised under a temporary subpath (start page, nested route, chunk, icon, manifest, service worker), and the normal build still serves at the domain root.
- [ ] Backup → import round-trips the full state, and a cleared browser still loads a usable app shell offline.
