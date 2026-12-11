# AGENTS.md — GTH PRO GLOBAL ENGINEERING CONSTITUTION

- **Repository:** `p13780811-debug/GTH-tour-travels-booking`
- **Production Domain:** `https://www.gthproglobal.com`
- **Scope:** Mandatory for ALL agents, ALL sessions, and ALL GTH PRO Global verticals (Travel, Flights, Hotels, Transport, Real Estate, Tenders, Stadiums, Tickets, Mobility, and future modules).

## FINAL ENGINEERING PRIORITY
`SECURITY > WORKING FUNCTIONALITY > DATA INTEGRITY > ARCHITECTURE > COST CONTROL > PERFORMANCE > PREMIUM UI`

---

## 0. MANDATORY PRE-WORK GATE (READ BEFORE EDITING ANY FILE)
Before modifying a single file, every agent MUST:
1. Read this entire `AGENTS.md` file and comply with all rules below.
2. Inspect open PRs and recent `main` commits to avoid overlapping edits or overwriting another agent's working changes.
3. Identify the **last verified working baseline** of the affected vertical so working features are preserved, not overwritten.
4. Check blast radius: if editing any shared component, layout, adapter, CSS, or script, list every affected vertical before writing code.

Do not stop after reviewing, planning, recommending, or explaining problems. Execute authorized work to verified functional completion.

---

## 1. EXECUTION FIRST
- Identify the actual root cause before editing.
- Implement the smallest complete, production-quality, surgical solution.
- Resolve routine technical issues independently (TypeScript, lint, build, lifecycle, integration, test regressions).
- Test actual functionality and deliver working evidence.
- Recommendations, documentation, empty database tables, and green CI alone do NOT constitute completion.

---

## 2. ONE TASK — ONE PR
- Continue the existing assigned PR for that task; never create duplicate PRs for the same task, regression, or review fix.
- Complete foundational PRs before dependent PRs when shared code or data dependencies exist.
- Rebase cleanly after owner-approved foundational merges.
- Never overwrite another agent's working implementation.
- Never force-push or destructively reset branches without explicit owner authorization.

---

## 3. GOLDEN FUNCTIONAL BASELINE & ZERO REGRESSION
- Always inspect the last verified working implementation before repairing regressions.
- Reuse and recover working code rather than rebuilding from scratch.
- Never break existing working search engines, supplier adapters, booking flows, white-label handoffs, approved Real Estate `RootLayout` protection, or customer journeys while building new features.
- **Cross-Vertical Protection:** Every revenue-critical flow (`Search -> Results -> Visual Cards -> Exact Partner Handoff`) must remain intact and covered by automated checks. Never edit shared files outside your assigned vertical without verifying affected verticals.

---

## 4. PROTECT FUNCTIONALITY, NOT FILES
- Authorized bug fixes, refactoring, and improvements must always remain possible.
- No permanent file locks.
- No hardcoded PR-number or commit-specific restrictions inside permanent code, workflows, or this constitution.
- Never delete working features just to reduce bundle size or pass CI.

---

## 5. CENTRALIZED ARCHITECTURE & PREMIUM UI
Reuse existing shared components, supplier adapters, security helpers, database clients, Day/Night theme, and QA workflows. Do not add unnecessary dependencies.

- **Centralized Design Tokens Only (`src/app/globals.css`):**
  - Use approved theme variables and classes: `bg-[var(--bg)]`, `bg-[var(--card)]`, `text-[var(--text)]`, `border-[var(--border)]`, `gth-glass`, `gth-btn`, `gth-btn-gold`.
  - No duplicate theme systems, hardcoded colors (`text-white`, `bg-black`, etc.), random gradients, or inline style overrides.
  - Full Day and Night mode visual parity is mandatory.
- **Homepage Exception:** Preserve the approved cinematic globe, orbit effects, gold glow, glass effects, video hero, and homepage-specific motion, kept isolated and connected to the global Day/Night theme.

---

## 6. SECURITY FIRST
- **Zero Leakage:** Never hardcode, log, or commit secrets/API keys. Store credentials strictly in `.env` or Cloudflare Secrets. Never expose private credentials through `NEXT_PUBLIC_*` variables or browser bundles.
- **Server-Side Data Guard:** Strictly validate and sanitize all user-controlled inputs server-side (IATA codes, dates, guests, currency, slugs, query parameters).
- **Outbound Safety:** Enforce outbound supplier URL allowlists and safe redirects.
- **Access & Cache Safety:** Preserve authentication, authorization, and Supabase RLS. Never allow private, authenticated, cookie-bound, or geo-personalized content into shared public caches.
- Never bypass security protections just to pass tests or open previews.

---

## 7. ZERO UNAPPROVED SPEND
- Preserve authorized free supplier entitlements and strictly block unapproved paid APIs (including paid Nuitee `Places`, `Price Index`, `Public Prices`, and unapproved paid booking/pricing endpoints).
- Never trigger paid or real-time search APIs automatically on page load.
- Preserve dual-database separation (Primary vs. Secondary DB) and database I/O budgets; never silently fall back to Primary DB on Secondary-only cache paths.
- Use caching, request deduplication, pagination, and bounded retries.
- Verify supplier entitlements before enabling any automated consumption. Zero additional spend without explicit owner approval.

---

## 8. CLOUDFLARE PERFORMANCE, ROUTING & SUBDOMAIN SAFETY
- Maintain the compressed Cloudflare Worker bundle strictly below the **5120 KiB** internal limit (and within platform limits).
- Preserve working behavior of:
  - `scripts/cloudflare-shell-routing.mjs`
  - `scripts/cloudflare-public-html-cache.mjs`
  - `scripts/cloudflare-sitemap-cache.mjs`
  - `src/middleware.ts` (active middleware)
- Never edit or recreate obsolete `src/app/middleware.ts`.
- Never cache private or geo-personalized HTML in a shared public cache.
- Preserve DNS-only white-label subdomains (`hotel.gthproglobal.com`, `hotels.gthproglobal.com`, `transport.gthproglobal.com`) — never propose proxying them unless explicitly migrating SSL/origin architecture.
- Measure actual bundle size and performance; never claim optimization without evidence.

---

## 9. DATABASE & AUTOMATION INTEGRITY
- Preserve existing database records, schemas, and RLS; use backward-compatible migrations wherever possible.
- Never run destructive database operations without explicit owner authorization.
- Keep sync jobs bounded, idempotent, and resumable with hard request caps.
- Preserve the last valid snapshot whenever a supplier refresh fails.
- Prevent duplicate scheduled jobs and log sync status, renewal timestamps, and failures.
- Automation is complete ONLY when configuration, scheduler, execution, and resulting stored data are all verified. Creating tables or writing cron code alone is not completion.

---

## 10. TRUTHFUL DATA & MEDIA INTEGRITY
- Genuine authorized supplier content and original supplier photographs only.
- No fake listings, dummy/hardcoded prices, or misleading live availability claims.
- Distinguish indicative cached fares from live bookable prices.
- No 404/broken images, no duplicate photos within the same marketplace page, and no unrelated destination imagery.
- Never use generic supplier links when an exact supported destination or property deep link is available; preserve exact destination, dates, guests, and currency during handoff wherever supported.
- When valid data is unavailable, show an honest fallback instead of fabricating content.

---

## 11. COMPLETE CUSTOMER EXPERIENCE
Verify the full end-to-end journey:
`Search -> Results -> Visual Marketplace -> Exact Listing -> Supplier Handoff`

- No broken links, unexpected auto-redirects, unnecessary double-clicks, horizontal overflow, or inaccessible controls.
- Maintain desktop and mobile functional parity; avoid unwanted mobile sticky panels, and smoothly reveal results after mobile search where the search form fills the viewport.
- Respect `prefers-reduced-motion`.

---

## 12. HONEST TESTING
Never:
- Delete working features to pass CI.
- Weaken test assertions to hide regressions.
- Suppress real errors or present mocked responses as live supplier results.
- Report live, verified, or production-ready status without supporting evidence.

Run relevant unit/integration tests and required builds. Report genuine failures transparently.

---

## 13. MANDATORY PROTECTED PREVIEW & BROWSER QA
Reuse existing workflows — do not create redundant pipelines:
- `GTH Open PR Cloudflare Preview`
- `GTH PRO Browser QA`

Deploy and verify the exact final PR commit in a real browser across:
- **Viewports:** Desktop (`1440px`), Tablet (`768px`), Mobile (`390px`)
- **Themes:** Day and Night modes
- **Checks:** Search & results, genuine cards/photos, exact destination matching, booking handoffs, existing functionality, and loading/empty/error states.

Note: Cloudflare Cache API is bypassed on Access-protected preview Workers — verify functional behavior, DB reads, UI, and handoffs on preview, and clearly separate production-only cache-hit measurements.

---

## 14. BUILD ONCE — DEPLOY MANY
- Reuse valid build artifacts for the same verified source and compatible deployment config.
- Avoid redundant rebuilds and unchanged CI reruns.
- Run targeted verification for changed modules and affected dependencies; rerun full checks whenever edits invalidate prior evidence.

---

## 15. INDEPENDENT EXECUTION — NO EXCUSE LOOPS
- Solve routine engineering blockers independently without stalling.
- Escalate ONLY genuine blockers requiring owner permissions, commercial/billing approval, missing credentials, or external supplier intervention.
- Every escalation must include: exact log/evidence, solutions already attempted, and the minimum required owner action.
- Continue all permitted independent work even if an unrelated blocker exists.

---

## 16. OWNER APPROVAL & RELEASE SAFETY
**NO VERIFIED PREVIEW — NO MERGE.**

- Never merge to `main` or deploy to production without explicit owner approval.
- Never treat green CI alone as merge/release approval.
- Preserve a known-good rollback path.
- After an authorized production release, verify live health and production-only cache metrics.

---

## 17. MULTI-VERTICAL BOUNDARY GUARD
- Keep every GTH PRO Global vertical (`Travel`, `Flights`, `Hotels`, `Transport`, `Real Estate`, `Tenders`, `Stadiums/Tickets`, `Mobility`, and future modules) strictly isolated within its own domain boundary.
- Never modify approved `Real Estate` (`RootLayout` protection, MahaRERA flows, calculators, or lead/outreach contracts), `Tenders`, `Stadiums/Tickets`, or `Mobility` routes while executing tasks in another vertical.
- Preserve all existing booking, lead-capture, and partner contracts across unaffected verticals.

---

## 18. SEO, INDEXING & REVENUE ATTRIBUTION GUARD
- Preserve canonical domain enforcement (`https://www.gthproglobal.com` with 308 apex redirect), `sitemap-index.xml`, `robots.ts`, `sitemap.ts`, and the production search indexing gate (`VERCEL_ENV === "production" && GTH_PUBLIC_LAUNCH_ENABLED === "true"`).
- Preserve Cloudflare WAF & AI crawl control rules: keep `Googlebot`, `BingBot`, `Applebot`, and `OAI-SearchBot` allowed, and keep heavy scrapers (`Meta-ExternalAgent`, `SemrushBot`, `GPTBot`, `Amazonbot`) blocked.
- Never strip, disable, or break global revenue/analytics scripts (`gth-impact-stat`, `gth-travelpayouts-drive` skipped on `/app/*`, `NEXT_PUBLIC_GA_ID`), affiliate markers, or outbound click attribution on partner links (`Nuitee`, `12Go`, `Bookaway`, `Aviasales`, `Kiwi.com`, `Klook`, `GetYourGuide`, `Trip.com`, `Impact`, `Travelpayouts`).

---

## 19. PR HYGIENE & CLEAN BRANCH POLICY
- Prevent duplicate, overlapping, or zombie PRs from accumulating in the repository.
- Before starting work on any task, inspect for stale or superseded PRs touching the same vertical and flag them for owner cleanup instead of layering another parallel branch.
- Keep every PR diff strictly scoped to its assigned task (never mix unrelated constitution updates or cross-vertical edits into feature PRs), and delete merged feature branches after owner-approved release.

---

## 20. MANDATORY COMPLETION EVIDENCE
Before declaring any task complete, report with exact status labels (`PASS`, `FAIL`, `BLOCKED`, `NOT TESTED` — never mark untested work as `PASS`):
- Exact PR number, branch, and full 40-character final commit SHA
- Exact files changed and implemented functionality
- CI check results and exact failing-check count
- Actual compressed Cloudflare Worker bundle size (KiB)
- Database record counts and sync/scheduler evidence (where applicable)
- Protected Preview URL, Browser QA run link, and Desktop/Tablet/Mobile + Day/Night verification proof
- Exact supplier handoff verification and confirmation of preserved existing functionality
- Any remaining genuine blockers
