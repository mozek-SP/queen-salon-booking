-- =====================================================================
-- The Queen Salon and Spa — Omnichannel Booking System
-- Migration 0001: core schema, RLS, atomic booking RPC
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Enums ----------
do $$ begin
  create type public.source_channel as enum ('line', 'whatsapp', 'facebook', 'instagram', 'web');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.booking_status as enum ('confirmed', 'completed', 'cancelled', 'no_show');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending_pay_at_store', 'paid');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.sync_status as enum ('synced', 'pending', 'failed');
exception when duplicate_object then null; end $$;

-- ---------- services ----------
create table if not exists public.services (
  id             uuid primary key default gen_random_uuid(),
  category       text not null,
  name_th        text not null,
  name_en        text not null,
  duration_mins  int  not null check (duration_mins > 0),
  price_thb      numeric(10,2) not null check (price_thb >= 0),
  is_active      bool not null default true,
  sort_order     int  not null default 0,
  created_at     timestamptz not null default now()
);
create index if not exists services_active_sort_idx on public.services (is_active, category, sort_order);

-- ---------- customers ----------
create table if not exists public.customers (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  phone           text not null,
  line_user_id    text unique,
  whatsapp_phone  text unique,
  meta_psid       text unique,
  ig_scoped_id    text unique,
  created_at      timestamptz not null default now()
);
create index if not exists customers_phone_idx on public.customers (phone);

-- ---------- shop_settings (singleton row id = 1) ----------
create table if not exists public.shop_settings (
  id                       int primary key default 1 check (id = 1),
  open_time                time not null default '10:00',
  close_time               time not null default '20:00',
  slot_interval_mins       int  not null default 30 check (slot_interval_mins between 5 and 240),
  max_concurrent_bookings  int  not null default 1 check (max_concurrent_bookings >= 1),
  -- Array mixing weekday numbers (0 = Sunday … 6 = Saturday) and ISO dates, e.g. [1, "2026-12-31"]
  closed_days              jsonb not null default '[]'::jsonb,
  timezone                 text not null default 'Asia/Bangkok',
  min_lead_time_mins       int  not null default 60,
  max_advance_days         int  not null default 60,
  updated_at               timestamptz not null default now()
);
insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

-- ---------- bookings ----------
create table if not exists public.bookings (
  id                        uuid primary key default gen_random_uuid(),
  booking_code              text not null unique,
  customer_id               uuid not null references public.customers(id) on delete restrict,
  source_channel            public.source_channel not null default 'web',
  services_json             jsonb not null,
  total_duration_mins       int not null check (total_duration_mins > 0),
  total_price_thb           numeric(10,2) not null check (total_price_thb >= 0),
  start_time                timestamptz not null,
  end_time                  timestamptz not null,
  booking_status            public.booking_status not null default 'confirmed',
  payment_status            public.payment_status not null default 'pending_pay_at_store',
  notes                     text,
  google_calendar_event_id  text,
  google_sheet_row_index    int,
  sync_status               public.sync_status not null default 'pending',
  sync_error                text,
  sync_attempts             int not null default 0,
  last_synced_at            timestamptz,
  created_at                timestamptz not null default now(),
  updated_at                timestamptz not null default now(),
  constraint bookings_time_order check (end_time > start_time)
);
create index if not exists bookings_time_idx   on public.bookings (start_time, end_time) where booking_status <> 'cancelled';
create index if not exists bookings_sync_idx   on public.bookings (sync_status) where sync_status <> 'synced';
create index if not exists bookings_customer_idx on public.bookings (customer_id);

-- ---------- booking code counters (QS-YYYYMMDD-NNN) ----------
create table if not exists public.booking_code_counters (
  day      date primary key,
  last_no  int not null default 0
);

-- ---------- admin users (who may access /admin) ----------
create table if not exists public.admin_users (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ---------- updated_at trigger ----------
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists bookings_touch on public.bookings;
create trigger bookings_touch before update on public.bookings
  for each row execute function public.touch_updated_at();

drop trigger if exists shop_settings_touch on public.shop_settings;
create trigger shop_settings_touch before update on public.shop_settings
  for each row execute function public.touch_updated_at();

-- =====================================================================
-- Row Level Security
-- =====================================================================
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

alter table public.services              enable row level security;
alter table public.customers             enable row level security;
alter table public.bookings              enable row level security;
alter table public.shop_settings         enable row level security;
alter table public.booking_code_counters enable row level security;
alter table public.admin_users           enable row level security;

-- Public can read active services + shop settings
drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services
  for select using (is_active or public.is_admin());

drop policy if exists services_admin_write on public.services;
create policy services_admin_write on public.services
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists settings_public_read on public.shop_settings;
create policy settings_public_read on public.shop_settings
  for select using (true);

drop policy if exists settings_admin_write on public.shop_settings;
create policy settings_admin_write on public.shop_settings
  for update using (public.is_admin()) with check (public.is_admin());

-- Customers & bookings: admins only (public writes go through the service-role API)
drop policy if exists customers_admin_all on public.customers;
create policy customers_admin_all on public.customers
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists bookings_admin_all on public.bookings;
create policy bookings_admin_all on public.bookings
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists admin_users_self_read on public.admin_users;
create policy admin_users_self_read on public.admin_users
  for select using (user_id = auth.uid());

-- =====================================================================
-- Atomic booking RPC — guarantees zero double-booking
-- =====================================================================
create or replace function public.create_booking_atomic(
  p_customer_name  text,
  p_phone          text,
  p_service_ids    uuid[],
  p_start_time     timestamptz,
  p_source         public.source_channel default 'web',
  p_line_user_id   text default null,
  p_notes          text default null
) returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  s              public.shop_settings;
  v_services     jsonb;
  v_found        int;
  v_duration     int;
  v_price        numeric(10,2);
  v_end          timestamptz;
  v_local_start  timestamp;
  v_local_end    timestamp;
  v_local_date   date;
  v_peak         int;
  v_customer_id  uuid;
  v_code_day     date;
  v_no           int;
  v_code         text;
  v_booking      public.bookings;
begin
  if coalesce(trim(p_customer_name), '') = '' or coalesce(trim(p_phone), '') = '' then
    raise exception 'INVALID_CUSTOMER' using errcode = 'P0001';
  end if;
  if p_service_ids is null or array_length(p_service_ids, 1) is null then
    raise exception 'NO_SERVICES' using errcode = 'P0001';
  end if;

  -- 1) Serialize all booking writes: lock the singleton settings row.
  select * into s from public.shop_settings where id = 1 for update;

  -- 2) Snapshot services & prices from the DB (never trust client prices).
  select
    jsonb_agg(jsonb_build_object(
      'id', sv.id, 'category', sv.category, 'name_th', sv.name_th, 'name_en', sv.name_en,
      'duration_mins', sv.duration_mins, 'price_thb', sv.price_thb
    ) order by sv.sort_order),
    count(*), sum(sv.duration_mins), sum(sv.price_thb)
  into v_services, v_found, v_duration, v_price
  from public.services sv
  where sv.id = any(p_service_ids) and sv.is_active;

  if v_found is distinct from (select count(distinct x) from unnest(p_service_ids) x) then
    raise exception 'INVALID_SERVICES' using errcode = 'P0001';
  end if;

  v_end         := p_start_time + make_interval(mins => v_duration);
  v_local_start := p_start_time at time zone s.timezone;
  v_local_end   := v_end at time zone s.timezone;
  v_local_date  := v_local_start::date;

  -- 3) Business-hour / calendar validation.
  if p_start_time < now() + make_interval(mins => s.min_lead_time_mins) then
    raise exception 'TOO_SOON' using errcode = 'P0001';
  end if;
  if v_local_date > (now() at time zone s.timezone)::date + s.max_advance_days then
    raise exception 'TOO_FAR' using errcode = 'P0001';
  end if;
  if s.closed_days @> to_jsonb(extract(dow from v_local_date)::int)
     or s.closed_days @> to_jsonb(to_char(v_local_date, 'YYYY-MM-DD')) then
    raise exception 'SHOP_CLOSED' using errcode = 'P0001';
  end if;
  if v_local_start::time < s.open_time
     or v_local_end::date <> v_local_date
     or v_local_end::time > s.close_time then
    raise exception 'OUTSIDE_HOURS' using errcode = 'P0001';
  end if;

  -- 4) Capacity check: peak concurrency across the requested interval.
  select coalesce(max(c), 0) into v_peak
  from (
    select (
      select count(*) from public.bookings b
      where b.booking_status <> 'cancelled'
        and b.start_time <= pt.t and b.end_time > pt.t
    ) as c
    from (
      select p_start_time as t
      union
      select b.start_time from public.bookings b
      where b.booking_status <> 'cancelled'
        and b.start_time > p_start_time and b.start_time < v_end
    ) pt
  ) x;

  if v_peak >= s.max_concurrent_bookings then
    raise exception 'SLOT_UNAVAILABLE' using errcode = 'P0001';
  end if;

  -- 5) Upsert customer (LINE userId first, then phone).
  if p_line_user_id is not null then
    select id into v_customer_id from public.customers where line_user_id = p_line_user_id;
  end if;
  if v_customer_id is null then
    select id into v_customer_id from public.customers
    where phone = trim(p_phone)
      and (p_line_user_id is null or line_user_id is null)
    order by created_at desc limit 1;
  end if;

  if v_customer_id is null then
    insert into public.customers (name, phone, line_user_id)
    values (trim(p_customer_name), trim(p_phone), p_line_user_id)
    returning id into v_customer_id;
  else
    update public.customers
       set name = trim(p_customer_name),
           phone = trim(p_phone),
           line_user_id = coalesce(line_user_id, p_line_user_id)
     where id = v_customer_id;
  end if;

  -- 6) Generate booking code QS-YYYYMMDD-NNN (by creation date, shop timezone).
  v_code_day := (now() at time zone s.timezone)::date;
  insert into public.booking_code_counters as c (day, last_no) values (v_code_day, 1)
  on conflict (day) do update set last_no = c.last_no + 1
  returning last_no into v_no;
  v_code := 'QS-' || to_char(v_code_day, 'YYYYMMDD') || '-' || lpad(v_no::text, 3, '0');

  -- 7) Insert booking.
  insert into public.bookings (
    booking_code, customer_id, source_channel, services_json,
    total_duration_mins, total_price_thb, start_time, end_time,
    booking_status, payment_status, notes, sync_status
  ) values (
    v_code, v_customer_id, p_source, v_services,
    v_duration, v_price, p_start_time, v_end,
    'confirmed', 'pending_pay_at_store', nullif(trim(p_notes), ''), 'pending'
  ) returning * into v_booking;

  return v_booking;
end $$;

revoke all on function public.create_booking_atomic(text, text, uuid[], timestamptz, public.source_channel, text, text) from public, anon, authenticated;
grant execute on function public.create_booking_atomic(text, text, uuid[], timestamptz, public.source_channel, text, text) to service_role;
