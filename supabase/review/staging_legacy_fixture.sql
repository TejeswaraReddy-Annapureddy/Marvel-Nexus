-- Disposable, empty staging project only. Never run on the existing project.
-- Structural replica based on Phase 2 metadata, not a schema dump.
-- JSON check literals, allowed statuses and defaults are inferred for testing.
begin;
do $$
begin
  if exists (select from auth.users) or to_regnamespace('nexus_private') is not null
    or exists (select from pg_class where relnamespace='public'::regnamespace and relkind in ('r','p')) then
    raise exception 'Fixture requires empty staging';
  end if;
end $$;
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferences jsonb not null default '{}' check (jsonb_typeof(preferences)='object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.watch_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  content_id text not null constraint valid_content_id check (char_length(content_id) between 1 and 200),
  updated_at timestamptz not null default now(),
  status text not null constraint valid_watch_status check (status in ('watched','watching','unwatched','want-to-watch','skipped')),
  episodes_watched integer[] not null default '{}' constraint valid_episode_numbers
    check (cardinality(episodes_watched)<=1000 and array_position(episodes_watched,null) is null and 0<all(episodes_watched)),
  primary key(user_id,content_id)
);
create table public.saved_plans (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_data jsonb not null constraint valid_plan_data check (jsonb_typeof(plan_data)='object'),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
alter table public.watch_progress enable row level security;
alter table public.saved_plans enable row level security;
revoke all on public.profiles,public.watch_progress,public.saved_plans from public,anon,authenticated;
grant select,insert,update,delete on public.profiles,public.watch_progress,public.saved_plans to authenticated;
create policy "Users manage own profile" on public.profiles for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Users manage own progress" on public.watch_progress for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy "Users manage own saved plan" on public.saved_plans for all to authenticated
  using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
commit;
