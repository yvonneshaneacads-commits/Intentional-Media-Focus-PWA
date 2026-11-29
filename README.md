# Deliberate — watch on purpose

A private, local-first Progressive Web App that replaces the YouTube feed with an intentional viewing vault. Curate channels, nest playlists, lock videos behind scheduled focus blocks, and let a small companion track the growth-vs-junk balance of your week.

Everything runs in the browser. There is no account, no server and no API key to configure — your vault lives in `localStorage` under the versioned key `app_state_v1` and can be exported as a JSON backup.

---

## What's inside

- **Dashboard** — editable widget layout, profile banner, streak, today's blocks, pinned playlists, channel strip, 7-day ratio chart and merit log.
- **Companion** — the drawn companion or your own uploaded image, animated with a float, breathing scale, mood-coloured glow and sparkles.
- **Library** — nested playlist folders with colour/emoji, pinning, intent/format/status filters, folder looping and a multi-select queue builder.
- **Channels** — your curated catalog with notes, tags and saved videos; the public Atom feed is attempted with a clear CORS status, and quick-add always works.
- **Schedule** — daily timeline (04:00–23:00), weekly grid and monthly overview; one-off or weekly blocks with a focus objective, reminder lead time and `.ics` export.
- **Player** — `youtube-nocookie` embed with no feed/suggestions/comments, custom controls, single-video and queue loops, shuffle, speed presets, sleep timer, Media Session lock-screen controls and a best-effort screen-off audio mode.
- **Merit system** — growth/neutral/junk watch minutes drive XP, HP, attributes and streaks; scheduled completions award +50 XP when you watch 80% in-window.
- **Theme engine** — the theme is built from the image you upload: its dominant tone becomes the background scale, its strongest colour the accent, and text ink is contrast-checked. You can also choose from seven presets (light and dark), flip light/dark, set your own base, accent and second accent, or fine-tune saturation and surface brightness; the panel shows the live contrast ratio (WCAG AA/AAA).
- **Banner & typography** — the banner is edited in Profile settings (upload, remove, gradient), its gradient derives from the active theme, and the interface font (sans/mono/serif) and size (compact/default/large) are selectable.
- **PWA** — app mark, web manifest, maskable icons, offline shell via a service worker registered relative to its own scope, plus install guidance.

## Local development

```bash
pnpm install
pnpm dev          # http://localhost:8080
pnpm check        # lint + type-check + unit tests
pnpm build        # static export into dist/
```

## Publish to GitHub Pages

The repository already contains `.github/workflows/deploy.yml`, so publishing is a one-time setup. Project sites are served from `https://<username>.github.io/<repo-name>/`, and the workflow builds with that sub-path baked into chunks, links, icons, manifest and service worker.

1. **Download the code** from Enter (project menu → *Download Code*) and unzip it.
2. **Create a repository** on GitHub. Make it **public** — GitHub Pages on a private repository requires a paid plan. Do not initialise it with a README (you already have one).
3. **Push this project** from the unzipped folder (the folder is already a git repository):

   ```bash
   git remote remove origin 2>/dev/null || true
   git remote add origin https://github.com/<username>/<repo-name>.git
   git branch -M main
   git push -u origin main
   ```

   If git asks for credentials, use a personal access token as the password (GitHub → *Settings → Developer settings → Personal access tokens*), or push through GitHub Desktop.
4. **Turn on Pages**: repository → *Settings → Pages → Build and deployment → Source: **GitHub Actions***.
5. **Wait for the run**: the *Actions* tab shows “Deploy to GitHub Pages”. When it turns green, the Pages URL appears in the deployment summary. Open it — the app loads, and your browser offers *Install app* / *Add to Home Screen*.
6. **Install it**: Android Chrome → menu → *Install app*; iPhone Safari → *Share → Add to Home Screen*. The installed app opens full-screen, and is the only place iOS allows the notification scheduler to work.

No file needs editing for a normal project repository: the workflow reads the repository name for the sub-path automatically. Every later `git push` to `main` redeploys.

### Pages troubleshooting

| Symptom | Fix |
| --- | --- |
| Blank page, 404 on `/_next/...` | The site was published from a machine without the sub-path build. Let the included workflow build it (don't upload `dist/` by hand). |
| Repo named `<username>.github.io` shows broken paths | That is a user site served from the root; the workflow already detects it and builds with an empty base path — re-run the workflow after renaming. |
| Renamed the repository | Re-run *Deploy to GitHub Pages* so the new sub-path is built in. |
| Pages deploy fails with “not enabled” | Set *Settings → Pages → Source* to **GitHub Actions** and re-run. |
| Old version keeps loading | Hard-refresh once; the service worker fetches navigation network-first, so a reload picks up new HTML. |
| Custom domain | Add it under *Settings → Pages*, then change the workflow to build with `GH_PAGES_BASE_PATH: ''` (root deployment). |

## Data, privacy and limits

- All state is client-side and versioned (`app_state_v1`); Settings exports/imports a full JSON backup (`Export Full Backup`) and can clear the vault.
- Nothing is uploaded. There is no account, sync or analytics call in this build; the storage layer is an adapter so a future cloud sync can be added without changing UI components.
- Video playback uses YouTube's iframe player; thumbnails load from `i.ytimg.com`. Some networks and embedded previews block playback — the player reports it instead of failing silently.
- Screen-off audio asks configurable public Piped/Invidious instances for a direct audio stream. These are community-run and can be slow or offline; the player tries each in order and shows which one answered.
- The public YouTube channel feed is usually blocked by CORS in browsers, so channel videos are added with quick-add. This is stated in the UI.
- Notifications only fire while the app is open (a 30-second foreground check). For reminders with the app closed, export a block to `.ics` and let Apple/Google Calendar handle it.
- The site is intentionally `noindex`: a personal vault has nothing to publish to search engines.

## Project notes

- Stack: Next.js App Router (static export), React, TypeScript, Tailwind, shadcn/Radix.
- `src/types/schema.ts` — every stored entity.
- `src/lib/store/` — external store, actions and persistence; `src/lib/storage/` — adapter, defaults/demo seed and migrations.
- `src/lib/schedule.ts`, `src/lib/merit.ts`, `src/lib/theme/palette.ts` — pure logic covered by `src/lib/**/*.test.ts`.
- `src/components/app/` — app shell, player, gates, views and widgets.
- `public/manifest.webmanifest`, `public/sw.js`, `public/icon-*.png` — PWA surface.
- `.github/workflows/deploy.yml` + the `build:pages` script — GitHub Pages publishing.

When editing in Enter, the preview and publish pipeline runs at the domain root; the Pages sub-path build only runs in GitHub Actions.
