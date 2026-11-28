// Public route registry: the single list of pages the site exposes.
//
// Every public page must be registered here with a stable `id`.
// The id keys seo.config.json overrides and stays the same when the URL
// changes. Dynamic paths ("/blog/[slug]") must provide `entries` so the
// static export, sitemap and hreflang alternates know every public URL.
// Use `access: "restricted"` (or `indexing: "noindex"`) for pages that need
// login or should stay out of search results.

import type { RouteDefinition } from "./types.ts";

export const routes = [
  {
    id: "home",
    name: "Home",
    path: "/",
    changeFrequency: "weekly",
    priority: 1,
  },
  {
    id: "library",
    name: "Library",
    path: "/library",
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    id: "channels",
    name: "Channels",
    path: "/channels",
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    id: "schedule",
    name: "Schedule",
    path: "/schedule",
    changeFrequency: "weekly",
    priority: 0.8,
  },
  {
    id: "profile",
    name: "Profile",
    path: "/profile",
    changeFrequency: "monthly",
    priority: 0.5,
  },
] satisfies RouteDefinition[];

export type RouteId = (typeof routes)[number]["id"];
