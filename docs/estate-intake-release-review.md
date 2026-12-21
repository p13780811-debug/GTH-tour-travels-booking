# Mumbai inventory intake: release review

This changes the website, not production database permissions. It is not authorization to merge,
deploy, spend money, publish a listing, or apply a live storage/database policy.

* Verify a new owner/authorized broker can sign in, use voice or pasted text, review suggested
  fields, submit manually or through the existing bulk document flow, and see an awaiting-review
  receipt on their own account. Use synthetic records on isolated fixtures only.
* Check the landing and form in desktop, tablet, mobile, day and night. Check the official
  MahaRERA link, calculators and aggregate-only market evidence. Preserve approved media credits.
* Probe the hosted Next and Cloudflare paths before cache: retired project detail/compare/dossier,
  app aliases, registry-preview API, and property sitemap shards must not serve copied records.
  Cross-pillar navigation and sitemap results must still work; don't purge unrelated caches.
* Before production, review Supabase access independently. Allowed columns in `public.properties`
  are currently publicly readable; an application 404 does not change PostgREST permissions.
  Restrict public registry data through independently reviewed DB policy and keep authenticated
  claims/submission identity matching narrowly scoped. Verify only permission and aggregate results,
  not raw contact values. Do not delete imported records or open public contact access.
* The listing photo bucket is public and has an authenticated upload policy. The application
  pauses listing uploads and rejects new photo URLs, but that is not a storage policy. Confirm
  dependencies, change access through Supabase Storage/Dashboard, and verify anonymous and
  authenticated access appropriately before launch. Do not change SQL storage internals.
  Preserve genuinely private claim uploads and authorized reviewer previews. No publication or
  broad review-role permissions are authorized by this draft.
* Existing owner/admin procedures remain governed separately. Before advertising or brokering
  inventory, verify authorization, regional requirements and image rights for the actual flow.
