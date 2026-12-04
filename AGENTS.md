# AGENTS.md — GTH PRO repository constitution

Read the roadmap and actual repository before changing anything. Harden existing modules; do not rewrite working features. Keep changes isolated and preserve unmerged work.

- Use `src/lib/router/deepLinkFactory.ts` as the central public booking-link contract; preserve itinerary, locale, currency, occupancy and attribution. Never fabricate a supplier contract.
- Use `src/lib/media/mediaFactory.ts` as the central image resolution contract. Preserve verified product identity, provenance and author/license. Prefer real verified supplier photography, then licensed static assets, then distinct category-matched editorial assets.
- No repeated image URL or identical asset in a single page/list/grid/carousel. Allocate with a page-scoped session, deterministic selection and no reuse on exhaustion: show a labeled text-only state rather than an invented photo. Never append cache-busting params to conceal duplication. Validate visible and lazy-loaded images in mobile/desktop day/night QA.
- No runtime native image-processing binaries or sharp imports. Offline asset conversion only; bounded, decoded and re-encoded WebP uploads must retain all existing auth, quotas, privacy, metadata stripping and storage MIME policies.
- Use only environment variables or existing deployment secrets. No hardcoded private keys, privileged client logic, public secret leakage, or raw internal errors. Validate and bound all untrusted input on the server.
- Preserve `src/app/globals.css`, RootLayout, working hotel SDK and theme, Supabase schema/records, DNS/bindings, recovery fast-path scripts, and approved links. Do not add a second CSS system.
- Check all automatic workflows (including database-writing push jobs) before merge. Do not modify protected data or production configuration to force a green check.
- Exact-SHA tests, production build, Worker runtime exercise, strict audit, licensed-media review and production smoke checks are mandatory before claiming completion. No fake live claims or blanket baseline exemptions.
