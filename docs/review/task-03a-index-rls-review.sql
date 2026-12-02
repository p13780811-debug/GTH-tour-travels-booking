-- TASK-03A REVIEW ONLY. No live DDL or data modifications.
-- This file is outside supabase/migrations. Executing it runs only metadata
-- SELECTs in a read-only transaction; proposed DDL below is commented out.
-- Before any separate approved maintenance window, verify dependencies, disk
-- headroom, write load, RLS plans, index validity and production rollback.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '5s';
SELECT n.nspname AS schema_name,c.relname AS table_name,c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS force_rls,
       has_table_privilege('anon',c.oid,'SELECT') AS anon_select_granted,
       has_table_privilege('authenticated',c.oid,'SELECT') AS authenticated_select_granted
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relkind IN ('r','p')
ORDER BY c.relrowsecurity,c.relname;
SELECT tablename,policyname,roles,cmd,permissive,qual,with_check
FROM pg_policies WHERE schemaname='public' ORDER BY tablename,policyname;
SELECT t.relname AS table_name,i.relname AS index_name,ix.indisunique,ix.indisprimary,
       ix.indisvalid,ix.indisready,pg_get_indexdef(i.oid) AS definition,
       EXISTS(SELECT 1 FROM pg_constraint c WHERE c.conindid=i.oid) AS constraint_owned,
       pg_relation_size(i.oid) AS bytes,coalesce(s.idx_scan,0) AS scans
FROM pg_index ix JOIN pg_class t ON t.oid=ix.indrelid
JOIN pg_class i ON i.oid=ix.indexrelid JOIN pg_namespace n ON n.oid=t.relnamespace
LEFT JOIN pg_stat_user_indexes s ON s.indexrelid=i.oid
WHERE n.nspname='public' AND t.relname IN ('hotel_catalog','hotels','properties')
ORDER BY t.relname,i.relname;
-- Inspect dependencies explicitly, including constraint and extension ownership.
SELECT i.relname AS index_name,d.deptype,pg_describe_object(d.classid,d.objid,d.objsubid) AS dependent
FROM pg_class i JOIN pg_namespace n ON n.oid=i.relnamespace
JOIN pg_depend d ON d.refclassid='pg_class'::regclass AND d.refobjid=i.oid
WHERE n.nspname='public' AND i.relname IN
 ('hotel_catalog_city_idx','idx_city','idx_featured','idx_rank','idx_unique_slug','idx_properties_slug','idx_properties_rera');
SELECT e.extname,n.nspname AS extension_schema FROM pg_extension e
JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='pg_trgm';
-- Planner estimate only; no ANALYZE or execution of the actual registry query.
EXPLAIN (COSTS,VERBOSE)
SELECT id,slug,title,rera_id,developer,builder_name,city,district,status
FROM public.properties
WHERE source_type IN ('registry','rera') AND ingestion_source ILIKE '%maharera%'
  AND rera_id IS NOT NULL AND (title ILIKE '%Mumbai%' OR rera_id ILIKE '%Mumbai%'
    OR city ILIKE '%Mumbai%' OR district ILIKE '%Mumbai%')
ORDER BY slug ASC LIMIT 35;
ROLLBACK;

-- DUPLICATE candidates, verified definitions at 2026-12-02; review AGAIN before applying.
-- Retain hotel_catalog_city_lower_idx (same lower(city) expression).
-- DROP INDEX CONCURRENTLY public.hotel_catalog_city_idx;
-- Retain idx_properties_city, idx_properties_featured, idx_properties_rank.
-- DROP INDEX CONCURRENTLY public.idx_city;
-- DROP INDEX CONCURRENTLY public.idx_featured;
-- DROP INDEX CONCURRENTLY public.idx_rank;
-- idx_unique_slug duplicates constraint-backed properties_slug_key; verify all dependencies first.
-- DROP INDEX CONCURRENTLY public.idx_unique_slug;
-- idx_properties_slug and idx_properties_rera overlap unique constraint indexes
-- but have observed scans; not approved for cleanup, assess plans before considering.

-- TARGETED candidates; NOT approved. Existing pg_trgm is present in current catalog.
-- Resolve extension schema/opclass first. Do not create a duplicate or blindly build
-- all indexes. Benchmark representative anonymous/RLS query plans on a safe clone;
-- prefer the smallest proven useful set and measure update overhead. Concurrent DDL
-- must run separately, outside a transaction, after explicit approval.
-- CREATE INDEX CONCURRENTLY gth_registry_maharera_slug_idx
--   ON public.properties (slug)
--   WHERE source_type IN ('registry','rera') AND ingestion_source ILIKE '%maharera%' AND rera_id IS NOT NULL;
-- CREATE INDEX CONCURRENTLY gth_registry_maharera_search_trgm_idx
--   ON public.properties USING gin (title gin_trgm_ops, rera_id gin_trgm_ops, city gin_trgm_ops, district gin_trgm_ops)
--   WHERE source_type IN ('registry','rera') AND ingestion_source ILIKE '%maharera%' AND rera_id IS NOT NULL;
-- CREATE INDEX CONCURRENTLY gth_hotel_catalog_name_source_idx ON public.hotel_catalog (name,source_id);
-- CREATE INDEX CONCURRENTLY gth_hotel_catalog_country_category_cursor_idx ON public.hotel_catalog (country_code,category,name,source_id);
-- CREATE INDEX CONCURRENTLY gth_hotels_public_name_cursor_idx ON public.hotels (name,id)
--   WHERE is_public AND media_rights_verified AND source_name IS NOT NULL;
-- Existing non-unique duplicates can be recreated from captured definitions if needed.
-- Never drop a constraint-owned, primary, invalid or dependency-bearing index.
-- RLS enabled does not prove policy correctness. Review private table grants,
-- SELECT/INSERT/UPDATE/DELETE policy predicates, functions and views separately.
