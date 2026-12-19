-- Cloud Autopilot for explicitly selected offer pages only.
-- Applied to contentpilot-staging as the affiliate_autopilot_cloud migration.
-- Sales, commissions, campaigns, personal tracking links, assets and local workspace records are not synced.
create schema if not exists extensions;
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create table if not exists public.affiliate_autopilot_offers (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 local_offer_id text not null check (char_length(local_offer_id) between 1 and 128),
 name text not null check (char_length(name) between 1 and 160), url text not null check (url ~* '^https://'),
 project_name text not null default '', network text not null default '', registry_slug text, commission_rate text,
 cookie_days integer check (cookie_days is null or cookie_days between 0 and 3650), fee numeric(14,4),
 interval_minutes integer not null default 1440 check (interval_minutes in (60,180,360,720,1440,2880)),
 status text not null default 'active' check (status in ('active','paused')), next_check_at timestamptz not null default now(),
 last_checked_at timestamptz, last_status integer, last_error text, last_snapshot jsonb,
 failure_count integer not null default 0 check (failure_count >= 0), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), unique (owner_id, local_offer_id),
 check (registry_slug is null or registry_slug ~ '^[a-zA-Z0-9_-]{1,120}$')
);
create table if not exists public.affiliate_autopilot_runs (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 offer_id uuid not null references public.affiliate_autopilot_offers(id) on delete cascade,
 status text not null check (status in ('success','error')), http_status integer,
 duration_ms integer not null default 0 check (duration_ms >= 0), changed_fields text[] not null default '{}',
 snapshot jsonb, error text, created_at timestamptz not null default now()
);
create table if not exists public.affiliate_autopilot_alerts (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users(id) on delete cascade,
 offer_id uuid not null references public.affiliate_autopilot_offers(id) on delete cascade,
 run_id uuid references public.affiliate_autopilot_runs(id) on delete set null, kind text not null,
 severity text not null default 'info' check (severity in ('info','warning','critical')),
 title text not null, detail text not null default '', before_value text, after_value text,
 read_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.affiliate_autopilot_runtime (
 key text primary key, value text not null, updated_at timestamptz not null default now()
);
create index if not exists affiliate_autopilot_offers_due_idx on public.affiliate_autopilot_offers(status,next_check_at) where status='active';
create index if not exists affiliate_autopilot_offers_owner_idx on public.affiliate_autopilot_offers(owner_id,status);
create index if not exists affiliate_autopilot_runs_owner_created_idx on public.affiliate_autopilot_runs(owner_id,created_at desc);
create index if not exists affiliate_autopilot_runs_offer_created_idx on public.affiliate_autopilot_runs(offer_id,created_at desc);
create index if not exists affiliate_autopilot_alerts_owner_created_idx on public.affiliate_autopilot_alerts(owner_id,created_at desc);
create index if not exists affiliate_autopilot_alerts_unread_idx on public.affiliate_autopilot_alerts(owner_id,created_at desc) where read_at is null;
alter table public.affiliate_autopilot_offers enable row level security;
alter table public.affiliate_autopilot_runs enable row level security;
alter table public.affiliate_autopilot_alerts enable row level security;
alter table public.affiliate_autopilot_runtime enable row level security;
revoke all on public.affiliate_autopilot_offers from anon;
revoke all on public.affiliate_autopilot_runs from anon;
revoke all on public.affiliate_autopilot_alerts from anon;
revoke all on public.affiliate_autopilot_runtime from anon,authenticated;
grant select,insert,update,delete on public.affiliate_autopilot_offers to authenticated;
grant select on public.affiliate_autopilot_runs to authenticated;
grant select,update on public.affiliate_autopilot_alerts to authenticated;
grant all on public.affiliate_autopilot_runtime to service_role;
drop policy if exists affiliate_autopilot_offers_select_own on public.affiliate_autopilot_offers;
create policy affiliate_autopilot_offers_select_own on public.affiliate_autopilot_offers for select to authenticated using ((select auth.uid())=owner_id);
drop policy if exists affiliate_autopilot_offers_insert_own on public.affiliate_autopilot_offers;
create policy affiliate_autopilot_offers_insert_own on public.affiliate_autopilot_offers for insert to authenticated with check ((select auth.uid())=owner_id);
drop policy if exists affiliate_autopilot_offers_update_own on public.affiliate_autopilot_offers;
create policy affiliate_autopilot_offers_update_own on public.affiliate_autopilot_offers for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
drop policy if exists affiliate_autopilot_offers_delete_own on public.affiliate_autopilot_offers;
create policy affiliate_autopilot_offers_delete_own on public.affiliate_autopilot_offers for delete to authenticated using ((select auth.uid())=owner_id);
drop policy if exists affiliate_autopilot_runs_select_own on public.affiliate_autopilot_runs;
create policy affiliate_autopilot_runs_select_own on public.affiliate_autopilot_runs for select to authenticated using ((select auth.uid())=owner_id);
drop policy if exists affiliate_autopilot_alerts_select_own on public.affiliate_autopilot_alerts;
create policy affiliate_autopilot_alerts_select_own on public.affiliate_autopilot_alerts for select to authenticated using ((select auth.uid())=owner_id);
drop policy if exists affiliate_autopilot_alerts_update_own on public.affiliate_autopilot_alerts;
create policy affiliate_autopilot_alerts_update_own on public.affiliate_autopilot_alerts for update to authenticated using ((select auth.uid())=owner_id) with check ((select auth.uid())=owner_id);
comment on table public.affiliate_autopilot_offers is 'Only explicitly selected public affiliate offer pages scheduled for cloud checks.';
comment on table public.affiliate_autopilot_runs is 'Cloud check history for selected affiliate offers only.';
comment on table public.affiliate_autopilot_alerts is 'Change alerts for selected affiliate offers only.';
comment on table public.affiliate_autopilot_runtime is 'Private worker configuration; service role only.';
