-- Apply ONLY to secondary Travel project tywrjpivrwvrkugwfera.
create table public.gth_hotel_catalog_refresh_leases (
 country_code text not null check (country_code ~ '^[A-Z]{2}$'),
 city_key text not null,
 reserved_at timestamptz not null,
 primary key(country_code,city_key)
);
alter table public.gth_hotel_catalog_refresh_leases enable row level security;
revoke all on public.gth_hotel_catalog_refresh_leases from public,anon,authenticated;
grant select,insert,update on public.gth_hotel_catalog_refresh_leases to service_role;
create function public.reserve_gth_hotel_catalog_refresh(p_country text,p_city_key text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare changed integer;
begin
 if not coalesce((p_country,p_city_key) in (
 ('JP','tokyo'),('IN','mumbai'),('IN','goa'),('IN','kolkata'),('IN','delhi'),
 ('TH','bangkok'),('AE','dubai'),('SG','singapore'),('GB','london'),('NL','rotterdam'),
 ('NL','amsterdam'),('US','new york'),('TR','istanbul'),('HK','hong kong'),('QA','doha'),
 ('AU','sydney'),('MY','kuala lumpur'),('FR','paris')),false) then return false; end if;
 insert into public.gth_hotel_catalog_refresh_leases as lease(country_code,city_key,reserved_at)
 values(p_country,p_city_key,statement_timestamp())
 on conflict(country_code,city_key) do update set reserved_at=excluded.reserved_at
 where lease.reserved_at<=statement_timestamp()-interval '7 days';
 get diagnostics changed = row_count;
 return changed=1;
end;
$$;
revoke all on function public.reserve_gth_hotel_catalog_refresh(text,text) from public,anon,authenticated;
grant execute on function public.reserve_gth_hotel_catalog_refresh(text,text) to service_role;
