/**
 * Optional deploy sub-path (GitHub Pages project sites live under
 * `https://<user>.github.io/<repo>/`). Next's `basePath` rewrites links and
 * bundle URLs; files in `public/` (manifest, service worker, icons) need the
 * same prefix for the browser to find them, which is what this helper is for.
 *
 * The value is injected at build time by `.github/workflows/deploy.yml`; when
 * unset every path stays at the domain root.
 */
const configured = process.env.NEXT_PUBLIC_APP_BASE_PATH ?? "";

export const APP_BASE_PATH = configured.replace(/\/+$/, "");

export function appPath(path: string): string {
  if (!APP_BASE_PATH) return path;
  return `${APP_BASE_PATH}${path.startsWith("/") ? path : `/${path}`}`;
}
