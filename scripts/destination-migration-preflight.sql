-- READ-ONLY migration preflight. Run independently on source and destination.
-- Never replace a missing source schema with assumptions.
BEGIN READ ONLY;
SET LOCAL statement_timeout = '8s';
SELECT json_build_object(
 'table_exists', to_regclass('public.destinations') IS NOT NULL,
 'columns', (SELECT coalesce(json_agg(json_build_object('name',column_name,'type',data_type,'udt',udt_name,'nullable',is_nullable,'default',column_default) ORDER BY ordinal_position),'[]'::json) FROM information_schema.columns WHERE table_schema='public' AND table_name='destinations'),
 'indexes', (SELECT coalesce(json_agg(indexdef ORDER BY indexname),'[]'::json) FROM pg_indexes WHERE schemaname='public' AND tablename='destinations'),
 'constraints', (SELECT coalesce(json_agg(json_build_object('name',conname,'type',contype,'definition',pg_get_constraintdef(oid)) ORDER BY conname),'[]'::json) FROM pg_constraint WHERE conrelid=to_regclass('public.destinations') OR confrelid=to_regclass('public.destinations')),
 'rls', (SELECT json_build_object('enabled',relrowsecurity,'forced',relforcerowsecurity) FROM pg_class WHERE oid=to_regclass('public.destinations')),
 'policies', (SELECT coalesce(json_agg(json_build_object('name',policyname,'roles',roles,'command',cmd,'using',qual,'check',with_check) ORDER BY policyname),'[]'::json) FROM pg_policies WHERE schemaname='public' AND tablename='destinations'),
 'dependent_views', (SELECT coalesce(json_agg(DISTINCT view_schema||'.'||view_name),'[]'::json) FROM information_schema.view_table_usage WHERE table_schema='public' AND table_name='destinations'),
 'triggers', (SELECT coalesce(json_agg(pg_get_triggerdef(oid)),'[]'::json) FROM pg_trigger WHERE tgrelid=to_regclass('public.destinations') AND NOT tgisinternal)
) AS migration_contract;
ROLLBACK;
