-- Additive owner-direct checkout review. No supplier or existing hotel data mutations.
begin;
create table if not exists public.hotel_direct_booking_connections (
 hotel_id uuid primary key references public.hotels(id) on delete cascade,
 checkout_url text not null check (char_length(checkout_url) between 9 and 1000 and left(checkout_url,8)='https://'),
 arrival_param text check (arrival_param ~ '^[A-Za-z][A-Za-z0-9_]{0,39}$'),
 departure_param text check (departure_param ~ '^[A-Za-z][A-Za-z0-9_]{0,39}$'),
 guests_param text check (guests_param ~ '^[A-Za-z][A-Za-z0-9_]{0,39}$'),
 enabled boolean not null default false,
 reviewed_by uuid not null references auth.users(id),
 reviewed_at timestamptz not null default now(),
 check ((arrival_param is null)=(departure_param is null))
);
alter table public.hotel_direct_booking_connections enable row level security;
revoke all on public.hotel_direct_booking_connections from public,anon,authenticated;
grant select(hotel_id,checkout_url,arrival_param,departure_param,guests_param,enabled) on public.hotel_direct_booking_connections to anon,authenticated;
grant select,insert,update on public.hotel_direct_booking_connections to service_role;
drop policy if exists "Reviewed direct hotel connections public" on public.hotel_direct_booking_connections;
create policy "Reviewed direct hotel connections public" on public.hotel_direct_booking_connections for select to anon,authenticated using (
 enabled and exists(select 1 from public.hotels h where h.id=hotel_id and h.is_public is true and h.media_rights_verified is true and h.source_name='GTH PRO Reviewed Hotel Partner')
);
commit;
