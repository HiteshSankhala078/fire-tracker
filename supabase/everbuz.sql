-- =====================================================================
-- Everbuz Business (/everbuz/) — Supabase setup
-- Supabase → SQL Editor → New query → paste ALL of this → Run (once).
-- Same project + same login as Fire Tracker / Kharcho.
-- =====================================================================

-- 1) Whole business data (1 row, id = 'main') — shared by the partners (Sanjay + Hitesh)
create table if not exists public.everbuz_state (
  id          text primary key,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  updated_by  uuid default auth.uid()
);
grant select, insert, update on public.everbuz_state to authenticated;
revoke all on public.everbuz_state from anon;
alter table public.everbuz_state enable row level security;
drop policy if exists "everbuz_state_rw" on public.everbuz_state;
create policy "everbuz_state_rw" on public.everbuz_state for all to authenticated using (true) with check (true);

-- 2) Daily backups (only added, never changed)
create table if not exists public.everbuz_backups (
  id          bigserial primary key,
  data        jsonb not null,
  created_at  timestamptz not null default now(),
  created_by  uuid default auth.uid()
);
grant select, insert on public.everbuz_backups to authenticated;
grant usage, select on sequence public.everbuz_backups_id_seq to authenticated;
revoke all on public.everbuz_backups from anon;
alter table public.everbuz_backups enable row level security;
drop policy if exists "everbuz_backups_read" on public.everbuz_backups;
drop policy if exists "everbuz_backups_add" on public.everbuz_backups;
create policy "everbuz_backups_read" on public.everbuz_backups for select to authenticated using (true);
create policy "everbuz_backups_add" on public.everbuz_backups for insert to authenticated with check (true);

-- 3) Live sync between phone and PC
do $$ begin
  alter publication supabase_realtime add table public.everbuz_state;
exception when duplicate_object then null; end $$;

-- Done ✅  Only users you add in Authentication → Users can log in (keep public sign-up OFF).
