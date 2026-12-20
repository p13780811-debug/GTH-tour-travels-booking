begin;
set local lock_timeout='4s';
do $$
declare
 missing_columns text;
begin
 select string_agg(format('public.%I.%I', required.table_name, required.column_name), ', ' order by required.table_name, required.column_name)
 into missing_columns
 from (
   select baseline.table_name, needed.column_name
   from (values
     ('properties', array['id','slug','title','rera_id','developer','builder_name','city','district','completion_date',
       'registration_date','official_source_url','status','source_type','ingestion_source','last_verified_at','location','taluka','pin_code','locality']),
     ('leads', array['id','property_id','phone','source','status','consent_at']),
     ('property_leads', array['id','property_id','project_name','full_name','phone','email','preferred_unit',
       'budget_range','intent_type','request_id','legacy_lead_id','status','created_at']),
     ('property_project_claims', array['id','project_id','status','rera_reference'])
   ) as baseline(table_name, column_names)
   cross join lateral unnest(baseline.column_names) as needed(column_name)
 ) as required
 where not exists (
   select 1 from information_schema.columns c
   where c.table_schema='public' and c.table_name=required.table_name and c.column_name=required.column_name
 );
 if missing_columns is not null then
   raise exception 'Property revenue migration: missing baseline columns: %', missing_columns;
 end if;
end $$;
alter table public.property_leads enable row level security;
alter table public.property_project_claims enable row level security;
revoke all on public.property_leads, public.property_project_claims from public, anon;
revoke insert on public.property_leads from authenticated;

-- General requirements have no property FK. Preserve all legacy CRM stages.
alter table public.property_leads
 alter column property_id drop not null,
 add column if not exists district text,
 add column if not exists locality text,
 add column if not exists rera_id text,
 add column if not exists buying_timeline text check (buying_timeline in ('Immediate','3-6m','Research')),
 add column if not exists source_page text,
 add column if not exists callback_claim_id uuid references public.property_project_claims(id),
 drop constraint if exists property_leads_preferred_unit_check,
 drop constraint if exists property_leads_status_check;
alter table public.property_leads
 add constraint property_leads_preferred_unit_check check(preferred_unit in ('Not decided','1 BHK','2 BHK','3 BHK','4 BHK','5+ BHK','4+ BHK','Commercial','Plot')),
 add constraint property_leads_status_check check(status in ('new','contacted','assigned','closed','qualified','viewing','closed_won','closed_lost','spam'));
create index if not exists property_callback_queue on public.property_leads(callback_claim_id,created_at desc) where callback_claim_id is not null;
alter table public.property_project_claims
 add column if not exists plan_tier text not null default 'free_claim' check(plan_tier in ('free_claim','verified_project','micro_market_spotlight','broker_lead_pack')),
 add column if not exists billing_status text not null default 'pending' check(billing_status in ('pending','paid','active')),
 add column if not exists invoice_reference text,
 add column if not exists project_verified boolean not null default false,
 add column if not exists featured_until timestamptz,
 drop constraint if exists property_project_claims_rera_reference_check,
 drop constraint if exists project_plan_guard;
alter table public.property_project_claims
 add constraint property_project_claims_rera_reference_check check(rera_reference ~ '^P([0-9]{11}|[RMCP][0-9]{13})$'),
 add constraint project_plan_guard check (
   (billing_status='pending' or (plan_tier<>'free_claim' and invoice_reference is not null and length(invoice_reference) between 2 and 80))
   and (not project_verified or (billing_status='active' and plan_tier in ('verified_project','micro_market_spotlight')))
   and (featured_until is null or (project_verified and plan_tier='micro_market_spotlight'))
 );
-- The existing auth.uid trigger, column grants and pending-only RLS still govern submission.
grant insert(plan_tier) on public.property_project_claims to authenticated;
create unique index if not exists one_verified_callback_per_project on public.property_project_claims(project_id)
 where status='approved' and project_verified and billing_status='active';

-- Expose only the active project identifier and the current placement expiry.
create or replace function public.gth_active_projects()
returns table(project_id bigint, featured_until timestamptz)
language sql stable security definer set search_path='' as $$
 select c.project_id, case when c.featured_until>now() then c.featured_until end
 from public.property_project_claims c
 where c.status='approved' and c.project_verified and c.billing_status='active'
 and c.plan_tier in ('verified_project','micro_market_spotlight')
$$;
revoke all on function public.gth_active_projects() from public;
grant execute on function public.gth_active_projects() to anon,authenticated,service_role;
create or replace view public.gth_registry_projects with (security_invoker=true) as
 select p.id,p.slug,p.title,p.rera_id,p.developer,p.builder_name,p.city,p.district,p.completion_date,
 p.registration_date,p.official_source_url,p.status,p.source_type,p.ingestion_source,p.last_verified_at,
 p.location,p.taluka,p.pin_code,a.project_id is not null as project_verified,a.featured_until
 from public.properties p left join public.gth_active_projects() a on a.project_id=p.id
 where p.source_type in ('registry','rera') and p.status is distinct from 'archived';
revoke all on public.gth_registry_projects from public,anon,authenticated;
grant select on public.gth_registry_projects to anon,authenticated,service_role;

-- Extended overload keeps the original eight-argument contract intact.
create or replace function public.gth_capture_property_lead(
 p_property_id bigint,p_full_name text,p_phone text,p_email text,p_preferred_unit text,p_budget_range text,
 p_intent_type text,p_request_id uuid,p_district text,p_locality text,p_timeline text,p_source text
) returns table(result_id bigint,created boolean)
language plpgsql security invoker set search_path='' as $$
declare
 project_title text := 'Buyer requirement';
 registration text;
 recipient uuid;
 new_id bigint;
 crm_id bigint;
begin
 if p_property_id is not null then
  select left(p.title,255),p.rera_id,p.district,coalesce(nullif(p.locality,''),p.city,p.taluka)
    into project_title,registration,p_district,p_locality from public.properties p
    where p.id=p_property_id and p.status is distinct from 'archived';
  if not found then raise exception 'Project unavailable' using errcode='P0002'; end if;
  select c.id into recipient from public.property_project_claims c where c.project_id=p_property_id
    and c.status='approved' and c.project_verified and c.billing_status='active';
 elsif coalesce(length(p_district),0) not between 2 and 80 then
  raise exception 'District required' using errcode='22023';
 end if;
 insert into public.property_leads(property_id,project_name,rera_id,district,locality,full_name,phone,email,
 preferred_unit,budget_range,intent_type,request_id,buying_timeline,source_page,callback_claim_id)
 values(p_property_id,project_title,registration,p_district,p_locality,p_full_name,p_phone,p_email,
 p_preferred_unit,p_budget_range,p_intent_type,p_request_id,p_timeline,p_source,recipient)
 on conflict(request_id) do nothing returning id into new_id;
 if new_id is null then
  return query select l.id,false from public.property_leads l where l.request_id=p_request_id;
  return;
 end if;
 if p_property_id is not null then
  insert into public.leads(property_id,phone,source,status,consent_at)
  values(p_property_id,p_phone,case when registration is null then 'property_enquiry' else 'registry_project_interest' end,'new',now()) returning id into crm_id;
  update public.property_leads set legacy_lead_id=crm_id where id=new_id;
 end if;
 return query select new_id,true;
end;
$$;
revoke all on function public.gth_capture_property_lead(bigint,text,text,text,text,text,text,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.gth_capture_property_lead(bigint,text,text,text,text,text,text,uuid,text,text,text,text) to service_role;
do $$ begin
 if exists(select 1 from pg_class where oid in ('public.property_leads'::regclass,'public.property_project_claims'::regclass) and not relrowsecurity)
 or has_any_column_privilege('anon','public.property_leads','SELECT,INSERT')
 or has_any_column_privilege('authenticated','public.property_leads','INSERT')
 or has_table_privilege('authenticated','public.property_leads','DELETE')
 or exists (
   select 1 from unnest(array['billing_status','project_verified','featured_until','invoice_reference','status']) as sensitive(column_name)
   where has_column_privilege('authenticated','public.property_project_claims',sensitive.column_name,'INSERT,UPDATE')
 )
 or has_column_privilege('authenticated','public.property_project_claims','plan_tier','UPDATE')
 then raise exception 'Unexpected revenue privileges'; end if;
end $$;
commit;
