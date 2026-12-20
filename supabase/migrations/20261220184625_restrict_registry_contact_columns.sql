begin;
set local lock_timeout='4s';
alter table public.properties enable row level security;
alter table public.properties_backup enable row level security;
revoke select on public.properties, public.properties_backup from public, anon, authenticated;
do $guard$
declare allowed text; backup_columns text; reader text;
begin
 select string_agg(quote_ident(attname),', ' order by attnum) into allowed
 from pg_attribute where attrelid='public.properties'::regclass and attnum>0 and not attisdropped
 and attname not in ('raw_json','agent_name','agent_phone','osm_evidence','registry_media_evidence');
 select string_agg(quote_ident(attname),', ') into backup_columns
 from pg_attribute where attrelid='public.properties_backup'::regclass and attnum>0 and not attisdropped;
 execute format('revoke select (%s) on public.properties_backup from public, anon, authenticated',backup_columns);
 revoke select (raw_json,agent_name,agent_phone,osm_evidence,registry_media_evidence)
 on public.properties from public, anon, authenticated;
 execute format('grant select (%s) on public.properties to anon, authenticated',allowed);
 foreach reader in array array['anon','authenticated'] loop
  if has_any_column_privilege(reader,'public.properties_backup','SELECT')
   or exists(select 1 from unnest(array['raw_json','agent_name','agent_phone','osm_evidence','registry_media_evidence']) c
       where has_column_privilege(reader,'public.properties',c,'SELECT'))
   or not has_column_privilege(reader,'public.properties','rera_id','SELECT')
  then raise exception 'Unexpected registry privileges'; end if;
 end loop;
 if not has_table_privilege('service_role','public.properties','SELECT') then raise exception 'Importer permission missing'; end if;
end $guard$;
commit;
