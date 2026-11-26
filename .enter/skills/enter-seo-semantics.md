---
name: enter-seo-semantics
description: Semantic HTML rules that make pages readable for search engines, AI crawlers and assistive tech. Use whenever generating or restructuring page markup.
---

## Rules

- Exactly one `<h1>` per page describing the page topic; headings descend without skipping levels (h1 → h2 → h3). Rule ids: `semantic.h1.missing`, `semantic.h1.multiple`, `semantic.heading.skip`.
- Page content goes inside the layout's `<main>`; use `header`, `nav`, `section`, `article`, `aside` and `footer` for their real roles. Do not add a second `<main>`.
- Navigation uses `next/link` or `<a href>` to the actual page URL; never use a clickable `div`/`span` or `onClick` + `router.push` as the only way to reach a page (`semantic.link.no_href`). Use `languagePath` for localized navigation so the default locale keeps its unprefixed URL.
- Multilingual sites: every language page links to its translations with real `<a href hreflang>` links in the server-rendered HTML. Keep the template's `LanguageSwitcher`; do not replace it with script-only navigation (`semantic.lang_links.missing`).
- Groups of similar items (cards, features, pricing tiers, team members, links) are lists: `<ul>` with one `<li>` per item, not a stack of identical `<div>`s (`semantic.list.repeated_blocks`). Give each `<section>` a heading (`<h2>`) or `aria-label` so it is a named region (`semantic.section.no_heading`).
- The layout keeps the skip link ("Skip to main content", first focusable element, targets `<main id="main">`). Do not remove it or the `id` (`semantic.skip_link.missing`).
- Images: descriptive `alt` for content images, `alt=""` for decorative ones; always set `width` and `height` (`semantic.img.alt_missing`, `perf.img.dimensions_missing`).
- Put the key information (what, who, where, price, contact) near the top of the page; name people, organizations, products and places the same way everywhere.
- One topic per URL; split unrelated topics into separate pages.
- Text visible to visitors must be rendered on the server: read translations with `getT(lang)` in server components, or `useTranslation()` in client components under the layout's `I18nProvider`. Never load page text only in `useEffect` (`content.empty`, `content.loading_only`): a public page whose exported `<main>` is empty or shows only "Loading…"/a skeleton fails the build, as does a page that skips `buildPageMetadata` (`route.unregistered`). Load the data in the server component, or mark a private/app-only route `access: "restricted"` or `indexing: "noindex"` in `src/seo/routes.ts`.
- Above-the-fold content and the LCP element start visible; animate from a visible state and respect `prefers-reduced-motion` (`perf.initial_opacity_zero`).

## Verify

`pnpm seo:verify` reports no `semantic.*`, `content.empty` or `content.loading_only` issues. Then run `pnpm check:browser`: it loads each page in headless Chrome and runs axe-core, so contrast, missing button/link names, form labels and ARIA mistakes appear as `a11y.*` issues. Fix every `a11y.*` warning on pages you changed; do not silence a rule to pass.
