# MahaRERA authorized CSV import

Use only an official or otherwise authorized export. Do not automate around portal session, cookie, CAPTCHA, or transient form-state behavior.

## Safety model

- Dry-run is the default and performs no database write.
- Only mapped public listing fields are accepted.
- PAN, email, bank/account, IFSC, Aadhaar, password/token/secret columns are detected and discarded.
- Rows that look like portal navigation are rejected.
- Existing RERA IDs are preserved with `ON CONFLICT DO NOTHING`.
- Imported records remain `verified=false`.
- The official MahaRERA search URL and exact RERA number are stored as provenance.
- Commit mode requires the offline-ingestion environment gate plus an explicitly approved Supabase project reference.

## Dry run

```bash
python src/app/real-estate/services/rera_csv_import.py ./maharera_mumbai_export.csv \
  --expected-city Mumbai
```

## Intentional commit

Set server-only ingestion credentials outside source control, enable the offline gate only for the import session, and pass the exact approved project ref:

```bash
python src/app/real-estate/services/rera_csv_import.py ./maharera_mumbai_export.csv \
  --expected-city Mumbai \
  --batch-size 50 \
  --commit \
  --expected-project-ref <approved-project-ref>
```

Do not use the legacy browser/session collector for production ingestion when an authorized export is available.

## Third-party registry snapshots: offline validation only

For the district snapshot with an `as_of` column, run:

```bash
python src/app/real-estate/services/rera_csv_import.py ./district-snapshot.csv --snapshot-dry-run
```

This accepts the legacy and current MahaRERA project ID formats, retains raw district
spelling, and allows omitted promoters. The three identified test entries in the
December 17, 2026 fixture are quarantined by exact registration ID. A matching
`--expected-city Raigad` accepts source district `Raigarh` without rewriting it.
Snapshot dates are not verification dates, and missing links are not synthesized.
The regular/daily writers reject snapshots. No download, approval, or write is
performed as part of the offline validation.

### Primary database preflight and pilot planning

- The live registry's primary API URL binding is `NEXT_PUBLIC_SUPABASE_URL`.
  The operator must compare the exact project ref with that binding in the
  production Worker configuration. The travel-content secondary is not a registry fallback.
- A test operator can supply `PGHOST=db.<approved-ref>.supabase.co`,
  `PGUSER` for a read-only Postgres login, `PGPASSFILE` for auth, and
  `PGSSLROOTCERT` for the trusted CA. With the approved primary URL in
  `NEXT_PUBLIC_SUPABASE_URL`, run `rera_csv_import.py --pilot-preflight
  --expected-project-ref <approved-ref>`. This is catalog-only, verifies a valid
  single-key non-partial unique index on `public.properties(rera_id)`, and prints
  only the ref, a masked hostname, and pass/fail data.
- `rera_csv_import.py ./district-snapshot.csv --snapshot-pilot
  --existing-rera-ids ./authorized-local-ids.txt` compares locally and reports
  existing IDs skipped, prospective inserts and zero updates. Do not add
  `--commit` for verification. A later approved commit requires a curated CSV
  of at most 25 ongoing rows, an exact approved file SHA-256, the approved ref,
  existing server-only write credentials/gate, and a successful read-only preflight.
  The writer uses conflict-ignore, not merge/update. No original URL, date,
  slug, photos, moderation or claims can be replaced by this pilot.

### Locality definitions

Locality queries are applied before the directory range and preview limit on
both runtime paths. Thane is the district; Panvel is the Raigad taluka or an
explicit recorded locality. Dombivli uses the Kalyan postal belt or a
recorded locality. Palava also needs named evidence. Navi Mumbai covers a
conservative subset of CIDCO nodes in both districts: an ambiguous shared
Panvel PIN is not enough by itself. These are discovery rules, not parcel-level
geocoding or estimates of complete live inventory.

Reference: [India Post office index](https://www.indiapost.gov.in/Financial/DOP_PDFFiles/PostOfficesOnline.pdf),
[CIDCO planned nodes](https://cidco.maharashtra.gov.in/Page?Token=DD88315540),
[MMRDA Kalyan Growth Centre](https://mmrda.maharashtra.gov.in/en/node/1863),
and [Lodha Palava locality and phase names](https://www.lodhagroup.com/palava-city/about-us).

The public snapshot provenance is [AskRera](https://askrera.com/data/maharera-registered-projects/),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), filtered to Thane and
Raigad. The copy does not imply a fresh regulator check.
