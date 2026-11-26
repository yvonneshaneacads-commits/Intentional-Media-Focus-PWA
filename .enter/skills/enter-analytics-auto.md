---
name: enter-analytics-auto
description: Preserve and extend Enter website analytics integration without bypassing the SDK.
---

## Rules

- Do not remove `<EnterAnalytics />` from the root layouts or bypass `bootstrapGeneratedSiteAnalytics()` in `src/analytics.ts`.
- Do not send analytics events with handwritten `fetch()` requests.
- For Enter Analytics custom/conversion events, use the SDK API instead of inventing a new client, and call it only from client components.
- User-owned GA4 is an independent optional destination. Read `src/lib/measurement/README.md`; use `enter.ga4.json`, the shipped consent/shared-loader adapter and `trackGoogleAnalyticsEvent`, without an Enter Analytics prerequisite. Never hardcode a default ID, infer consent from another checkbox or add an eager/duplicate Google snippet. Existing sites reuse their actual analytics consent manager; sites without one use the included accept/refuse/revise UI. Keep the exact published-host binding and public marker semantics, and preserve GSC META/sitemap.
- Never collect input values, passwords, tokens, cookies, or authorization headers as analytics properties.
- Prefer semantic HTML buttons, links, and forms so runtime auto-tracking remains stable.
