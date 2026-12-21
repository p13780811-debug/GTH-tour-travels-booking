begin;
create table if not exists public.business_orders (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  email text not null check(length(email) between 3 and 254),
  desk text not null check(desk in ('estate','tender','travel')),
  price_inr integer not null check(price_inr>0),
  status text not null default 'requested' check(status in ('requested','invoiced','paid','cancelled','revoked')),
  invoice text unique, receipt text unique, decision_ref text,
  reviewed_by uuid, created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), expires_at timestamptz,
  check(status not in ('invoiced','paid') or invoice is not null),
  check(status <> 'paid' or (receipt is not null and expires_at is not null))
);
create index if not exists business_orders_owner on public.business_orders(owner_id,desk,created_at desc);
create index if not exists business_orders_pending on public.business_orders(status,created_at);
create table if not exists public.business_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  desk text not null check(desk in ('estate','tender','travel')),
  title text not null check(length(title) between 1 and 100),
  place text not null check(length(place) between 1 and 80),
  due date not null, step integer not null check(step between 0 and 3),
  amount numeric(13,2) not null check(amount>=0), currency text not null check(currency ~ '^[A-Z]{3}$'),
  units integer not null check(units between 1 and 500 and (desk='travel' or units=1)),
  notes text not null check(length(notes)<=500), version integer not null default 1
);
create index if not exists business_entries_owner on public.business_entries(owner_id,desk,due);
alter table public.business_entries enable row level security;
alter table public.business_orders enable row level security;
revoke all on public.business_entries,public.business_orders from public,anon,authenticated;
grant select,insert,update,delete on public.business_entries to service_role;
grant select,insert,update on public.business_orders to service_role;

-- Serialize new orders and entries for one account and desk, including parallel requests.
create or replace function public.business_capacity() returns trigger
language plpgsql security invoker set search_path='' as $$
declare paid boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.owner_id::text || ':' || new.desk,0));
  select exists(select 1 from public.business_orders where owner_id=new.owner_id and desk=new.desk
     and status='paid' and expires_at>now()) into paid;
  if tg_table_name='business_orders' then
    if paid or exists(select 1 from public.business_orders where owner_id=new.owner_id and desk=new.desk
       and status in ('requested','invoiced')) then
      raise exception 'existing plan' using errcode='P4101';
    end if;
  elsif (select count(*) from public.business_entries where owner_id=new.owner_id and desk=new.desk)
     >= (case when paid then 200 else 5 end) then
    raise exception 'capacity' using errcode='P4102';
  end if;
  return new;
end;
$$;
revoke execute on function public.business_capacity() from public,anon,authenticated;
create or replace trigger business_entries_limit before insert on public.business_entries
  for each row execute function public.business_capacity();
create or replace trigger business_orders_limit before insert on public.business_orders
  for each row execute function public.business_capacity();
do $$
declare t regclass;
begin
  foreach t in array array['public.business_entries'::regclass,'public.business_orders'::regclass] loop
    if not (select relrowsecurity from pg_class where oid=t)
      or has_table_privilege('anon',t,'SELECT, INSERT, UPDATE, DELETE')
      or has_table_privilege('authenticated',t,'SELECT, INSERT, UPDATE, DELETE')
      or has_any_column_privilege('anon',t,'SELECT, INSERT, UPDATE')
      or has_any_column_privilege('authenticated',t,'SELECT, INSERT, UPDATE')
      then raise exception 'business access check failed'; end if;
  end loop;
end $$;
commit;
