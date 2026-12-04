# Draft deep-link migration
Not release approval. Scanner inventories tracked files; dynamic call sites and URL candidates require review. Strict mode fails on unresolved booking candidates. No paid API, schema, DNS, or deployment introduced.

## Contracts
- Nuitee: https://docs.liteapi.travel/docs/deeplinking-to-whitelabel and https://docs.liteapi.travel/docs/integrate-a-search-bar-widget — verified place/hotel identity, dates, occupancy and currency; language documented. Unknown identity stays local.
- 12Go: https://agent.12go.asia/ — public deep links supported; existing date/people query preferences are best-effort; no invented currency or language parameters.
- Bookaway: existing reviewed contract supports route and referral IDs, not dates/people. Alternative route must be verified.
- Trip.com: https://www.trip.com/partners/help/faq/tools — existing city listing is not a verified stay-prefilled result. No invented fields.
- Aviasales: https://support.travelpayouts.com/hc/en-us/articles/5711895629714-Aviasales-affiliate-links — existing itinerary encoding and marker; currency/locale unresolved.

## Release blockers
Full call-site migration; saved preference wiring; verified external supplier locale/currency and precise product identity; full build/security/browser evidence. Automated repair is limited to the exact audited widget replacement. No direct main push.

## 2026-12-01 supplier contract review
Trip.com official FAQ (https://www.trip.com/partners/help/faq/tools) states that specific-date affiliate flight and hotel links are not yet supported and that platform-generated affiliate links must not be modified. Therefore the legacy one-way URL pattern is not an automatic marketplace fallback. City-only links are discovery, not stay prefill. Nuitee supported fields are documented at https://docs.nuitee.com/docs/deeplinking-to-whitelabel. 12Go still requires independent supplier DOM evidence; shared resolver prevents unsupported currency/locale loss and preserves first-party intent. Non-runtime baseline entries are exact blobs only; real runtime candidates remain blocking. No supplier inventory or complete landing verification claimed.
