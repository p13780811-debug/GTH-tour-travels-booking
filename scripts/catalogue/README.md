# Public catalogue staging

Offline preparation only. No production binding, application change or deletion. These projections are **not a full backup**. Keep the originals, historic evidence, private staging, related tables and sync history intact. Never commit generated files.

Use Python 3.12 with psycopg 3 and trusted PostgreSQL CA certificates. Supply session-capable DSNs through the environment only. ATTRACTIONS_READ_DSN must target the secondary travel database. REGISTRY_READ_DSN must target the primary registry database. The reader requires the ability to assume anon and starts a repeatable-read, read-only transaction.

1. Review source counts, source/state variants and exclusion totals independently. Resolve any unmatched Maharashtra rows. Confirm current source IDs, counts, foreign keys, scheduled writes and backups. Use a private directory outside the checkout.
2. Run from this folder with a verified positive count per dataset.

```sh
python3 -m unittest -v test_d1_stage.py
python3 d1_stage.py attractions "$PRIVATE_DIR/attractions" --expected "$ATTRACTIONS_COUNT"
python3 d1_stage.py registry "$PRIVATE_DIR/registry" --expected "$REGISTRY_COUNT"
```

3. Inspect the manifest and estimated storage/write allowance before importing import.sql into a fresh isolated D1 staging target per dataset. Never target either SaaS database. The SQL deliberately fails on existing tables. A partial remote import must be investigated, never treated as complete.
4. Restore a trusted D1 export into a separate offline SQLite database. Verify with `python3 d1_stage.py attractions "$PRIVATE_DIR/attractions" --verify-restored "$RESTORED_DB"` and repeat for registry. The digest covers ordered normalized public fields only. All staged fields are text or NULL. Use explicit numeric conversion for coordinates and IDs in future readers.
5. Reconcile changes since snapshot. Before cutover, port search, detail, maps, sitemaps, counts, attribution and importer jobs. Exercise preview and production with rollback available. Keep private data isolated and preserve relational integrity. No source cleanup until recovery of all source fields and dependent workflows is verified.


## MahaRERA research only

Keep the registry in a dedicated D1 database with a read-only public research interface. Only a standalone registry entry link belongs on the marketplace. Preserve factual search, comparison, source credits, snapshot dates and the official [MahaRERA search](https://maharera.maharashtra.gov.in/projects-search-result). Label the official search as a lookup, never as verification. Do not use per-row outbound URLs.

Block cutover if a registry page, API, sitemap destination or import connects records to seller inventory, account activity, owner claims, media uploads, enquiries, appointments, affiliate offers, pricing, subscriptions, promotions or paid ranking. Do not join on slug or RERA number. Preserve existing independent seller tools outside the registry. Verify legacy URLs resolve to research-only pages before switching readers. The offline schema check alone cannot prove runtime isolation.
