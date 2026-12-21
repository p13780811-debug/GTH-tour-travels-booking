# GTH PRO Business pilot

Use /business for private work and /partners for discovery. The estate register is for a Mumbai team's own reference numbers. It does not query the registry, advertise inventory, ingest photos, match buyers or publish. Tender and travel support international references, local calendar dates and currency codes with up to two decimal places. No automatic bid, booking or vendor calls. One account owns each desk. Team sharing is outside this pilot.

## Before enabling accounts

- Apply the reviewed business_desks migration to an isolated Supabase environment first. Require the transaction to commit and check the grants below. Review migration history and release policy before production.
- Use the existing Supabase auth and rate limit configuration. Allow the exact /business return URL on approved origins. Verify the email link in the same browser. Verify two accounts cannot read, update or delete one another's entries. Confirm an anonymous request and a non-admin billing action are denied. Check that authenticated clients cannot directly query these tables.
- Test simultaneous attempts to create the sixth record, duplicate orders and duplicate receipts. Verify expiry, cancellation, revocation and export after expiry. Use a test admin with server-managed app_metadata.role set to admin.
- Review prices, invoice/tax terms, privacy, support and refund handling before taking money. Proposed single-desk prices for 30 days are INR 499 for property, 299 for tenders and 499 for travel. No automatic charge or recurring debit. Expiry prevents additional records above the free limit. Users can edit, delete and export existing records.
- Sign in as admin at /business. Check Billing review daily. Confirm the customer and price, issue the invoice separately and record its unique reference. Match cleared funds outside the app before confirming payment with a unique transaction reference. Never enter bank credentials or card details. Revoke after a verified reversal and reconcile externally. Keep financial records in the invoicing system as account deletion cascades to these tables.
- Roll back the app release if needed. Preserve records and grants.

```sql
select relname, relrowsecurity, has_table_privilege('anon',oid,'SELECT, INSERT, UPDATE, DELETE') as anon_access,
       has_table_privilege('authenticated',oid,'SELECT, INSERT, UPDATE, DELETE') as direct_access
from pg_class where relnamespace='public'::regnamespace and relname in ('business_entries','business_orders');
```

Expect two rows with RLS true and both access flags false.

## First demo

Ask the prospect to choose a desk and use a fictional reference. Add a deadline, amount and next action, change its stage, filter the list and export a CSV. For travel, copy the group estimate. Demonstrate clearing the temporary demo. Ask which manual task this would replace and whether they want a trial. Record consent before any follow-up. Track interested replies, demos, invoice requests and verified payments separately.
