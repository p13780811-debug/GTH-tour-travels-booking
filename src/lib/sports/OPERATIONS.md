# Sports Hub operations — draft, no automatic provider consumption

Public /sports and GET /api/sports/hub read snapshots only. Preview, build and local environments use reviewed calendar fallback; no supplier traffic. No new dependency, migration, workflow, scheduler, shared CSS or global navigation. The only write/refresh entry is POST /api/sports/hub, restricted to the production canonical host, production launch flag, trusted GTH_CLOUDFLARE_INGRESS runtime flag and existing CRON_SECRET bearer authentication. Do not put this token in a browser or expose it in logs. Rotate any previously disclosed provider key before activation.

After owner verifies free plan, current credit balance, provider terms and Redis free entitlement, the operator may initialize a non-expiring allowance once with JSON {"action":"initialize","confirmFreeTier":true,"credits":100} (choose 1–100 credits). Initialization does not contact the provider. Refresh one allowlisted competition/feed at a time with {"action":"refresh","confirmFreeTier":true,"sport":"soccer_epl","feed":"odds"}. No public refresh or scheduler. The account-wide free metadata check precedes each paid-credit endpoint, requires at least 25 credits left after the reserved worst-case cost, and verifies returned cost/remaining. The durable ledger has no automatic reset/refund. Missing ledger or Redis, unsupported/inactive sport, invalid quota headers, timeout or rate limit fails closed. The atomic reservation provisions a 24-hour circuit before any upstream call; only the same claim token may clear it after a successful snapshot write. A failed or interrupted refresh retains the circuit, including when Redis fails during error handling. The previous valid snapshot remains. Only the authorized owner should reconcile/reset the ledger outside the application after reviewing provider usage and entitlement; do not automatically reset or share the same provider key with another odds engine. Redis quotas/other consumers and provider subscription cannot be certified by code alone.

Existing env names: ODDS_API_KEY, CRON_SECRET, UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN, VERCEL_ENV, GTH_PUBLIC_LAUNCH_ENABLED, GTH_CLOUDFLARE_INGRESS. No new deployment variables. Odds: UK h2h, 1 credit reservation; scores: daysFrom=1, 2 credits reservation. Cricket and tennis competitions without documented scores support skip that endpoint. ATP/WTA uses documented individual tournament IDs, not invented aggregate keys. TTL: odds 1800s, scores 600s, metadata 3600s, retained last-good snapshots 86400s; aggregate regional/local read 300s. Old live scores are never presented as current. A fixed regional snapshot key and the shared atomic LIMIT_SCRIPT preserve scope without changing either shared allowlist. No exact venue inference from a home team; only reviewed exact team/day match, otherwise generic travel discovery.

No merge with older stadium-predictions PR #228 in parallel: it has an independent quota system and unverified provider/database gates. Keep this PR isolated until owner chooses one architecture. No automatic homepage/navbar/sitemap entry in this isolated change.

Security audit: PR #228 (dbd91022c93e1518703896b633a449bb9de6438e) uses Supabase stadium_prediction_api_budget, stadium_prediction_refresh_claims and reserve_stadium_prediction_budget RPC; no Redis namespace in its refresh path. PR #366 uses {gth:sports:v1}: exclusively. Separate storage does not isolate the provider account credit balance. Public reads never authorize refresh. Application errors are replaced with fixed messages; provider URL query authentication still requires infrastructure log redaction. Compile-only OpenNext success is not a browser/runtime or deployed-bundle secret audit.

## Owner-only dark-launch checklist (documentation, not authorization)

Do not execute the commands below from PR CI, a public browser, an automated job or this draft. First obtain explicit owner approval to merge and separately deploy; use the exact verified commit. Keep the existing production launch/ingress flags unchanged during this draft. Preview and non-production requests must not activate provider refresh. Never activate the independent PR #228 prediction refresh or cron alongside #366; confirm it remains disabled before allocating credits.

1. Before any provider use, inspect the Odds provider account dashboard and Upstash entitlement/usage manually. Record the remaining credits, plan, reset date and other consumers; rotate previously disclosed keys. Confirm infrastructure fetch/URL logging redacts the provider query and authentication headers; disable verbose tracing. Record the deployed commit and the dashboard baseline. Never include credentials in screenshots, artifacts or support messages.
2. On the owner-approved deployment, use the canonical HTTPS origin. First test public GET, invalid GET, and unauthenticated POST. No authentication or quota initialization is needed for these checks. The unauthorized POST must be HTTP 403 with the fixed error Not authorized. A redirect, 2xx, or any other status is not a pass; stop. In parallel compare provider dashboard credit counters before/after and verify no supplier request for this path using redacted runtime evidence. Dashboard counters alone cannot establish that a zero-credit metadata request never occurred. Do not continue if either observation is unavailable.

```bash
# Owner runs only after explicit deployment approval; never during PR review.
curl --silent --show-error --max-time 20 --write-out '\nHTTP %{http_code}\n' \
  'https://www.gthproglobal.com/api/sports/hub?sport=all&filter=upcoming'
curl --silent --show-error --max-time 20 --write-out '\nHTTP %{http_code}\n' \
  'https://www.gthproglobal.com/api/sports/hub?sport=unknown'
curl --silent --show-error --max-time 20 --write-out '\nHTTP %{http_code}\n' \
  --header 'Content-Type: application/json' \
  --data '{"action":"refresh","confirmFreeTier":true,"sport":"soccer_epl","feed":"odds"}' \
  'https://www.gthproglobal.com/api/sports/hub'
```

Expected status: GET 200 with normalized/reviewed data, invalid GET 400, unauthorized POST 403. Inspect actual body and headers; public responses are no-store. Review HTML/RSC responses and loaded client assets for accidental raw payload, error stack, private namespace or secret markers. Verify 360/390/768/1440px, day/night, empty state, filter controls, accessible contrast/focus and exact destination handoffs in a real browser. No provider calls are required for these checks.

3. **Separate explicit owner activation only.** If the preceding checks and quota review pass and the owner authorizes a controlled refresh, use a private Bash terminal with tracing disabled. Read the existing secret silently; never paste a secret into shell command history, URL, JSON, environment dump or output. The header is provided through stdin, not a command-line secret argument. Do not use curl verbose/trace options or redirects. Initialize the smallest reviewed allowance once (example: 1 credit, not a recurring budget); if already initialized/blocked, inspect the existing ledger without resetting it. Do not automatically rerun a failed or ambiguous request.

```bash
set +x
read -r -s -p 'Owner CRON_SECRET: ' sports_secret; printf '\n'
if [ -z "$sports_secret" ]; then unset sports_secret; exit 1; fi
sports_owner_post() {
  printf 'Authorization: Bearer %s\n' "$sports_secret" | \
    curl --silent --show-error --max-time 60 --write-out '\nHTTP %{http_code}\n' \
      --header @- --header 'Content-Type: application/json' --data "$1" \
      'https://www.gthproglobal.com/api/sports/hub'
}
# Execute once only if the ledger is absent and the owner approved the allowance.
sports_owner_post '{"action":"initialize","confirmFreeTier":true,"credits":1}'
# STOP here and review the status; initialization itself never contacts the provider.
# Only after explicit owner approval of one chargeable-credit attempt and dashboard
# evidence of active competition and >=26 remaining credits, execute the next line once:
# sports_owner_post '{"action":"refresh","confirmFreeTier":true,"sport":"soccer_epl","feed":"odds"}'
# If proceeding later, define the function again with a newly read secret.
unset sports_secret
unset -f sports_owner_post
```

The example refresh is commented out intentionally. Only the owner may uncomment it after reviewing the gates. Expected success is HTTP 200 with status updated; blocked, disabled, unavailable, unexpected status, timeout or ambiguous outcome requires investigation, not retry. Confirm the provider balance delta (no more than the reserved cost), durable ledger, updated timestamp and public snapshot; no automatic reset, refund or scheduler. Preserve last-good data and keep the circuit closed to new calls on failure. A preview cannot certify the production cache/Redis/ingress or actual supplier entitlement.

## Marketplace routes and indexing
Sports and prediction collections are cache-only. Valid sport paths are cricket, football and tennis. Fixture detail uses exact catalogue membership, not an arbitrary title or a provider lookup. Provider fixture IDs are scoped by allowlisted league; reviewed fixture IDs remain canonical when an exact reviewed team/date match is found. An expired provider snapshot may return 404; no invented historical result is retained. All canonical URLs use the primary domain; production indexing remains gated by the existing public launch flag. JSON-LD uses verified event facts only; unknown venues and unverified ticket offers are omitted, and non-sport calendar events use Event rather than SportsEvent. No new sitemap, middleware, cron, schema, dependency or global CSS. Add exact-head browser and rich-result validation to the owner QA checklist before release.

## Free channel and optional single-match research

Set GTH_SPORTS_TELEGRAM_CHANNEL to the verified public channel handle without @. The link is optional and independent of access passes. Publishing is manual. No alert is sent on page views.

GTH_SPORTS_RESEARCH_JSON is a private JSON object keyed by canonical prediction slug. Each entry requires reviewed set to true, start exactly matching the stored fixture, source containing the official HTTPS research page and notes containing 1–8 plain-text observations of 20–1200 characters each. Keep the entire value under 32,000 characters. Check the original source, date, sample size and uncertainty before approval. Only upcoming sports fixtures with a reviewed edition display a pass. No sample editions ship.

Pass requests open an email draft addressed to the existing support desk. Agree terms and confirm payment separately. For a confirmed account, set admin-managed Supabase app_metadata.sports_research_passes to an object mapping each purchased canonical fixture slug to its expiry in Unix seconds. Remove a key to revoke access. Allow the canonical prediction detail redirect in Supabase email settings. A pass does not grant access to other fixtures. Sign-in does not create accounts. The private endpoint rechecks the session, expiry, canonical fixture and publication on every request. Public hub responses omit private notes and market data.

## Informational forecasts

The fixture cards and public API use the same historical estimate. The calculator allows hypothetical pairings within one competition. It does not confirm scheduled matches. It uses only the reviewed records in forecast.ts, with no paid feed, credentials or requests. The method is a descriptive baseline with no backtested accuracy claim. It uses equally weighted win and opposing loss rates after adding one count per outcome per participant, with a separate draw estimate where applicable. Shares use largest-remainder rounding. A lead below three percentage points is inconclusive.

Verify new records against the named competition and season before editing. Review fixture times and source links before each release. Timed entries use UTC and Perth date-only entries close at local midnight. Remove postponed fixtures from the upcoming calendar. Retain previous IDs for archived links. Scheduled estimates stop on 1 June 2027 UTC until the next records review. The historical comparison remains available. This schedule is editorial and has no automatic results ingestion.
