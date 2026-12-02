create table public.rms_work_cache (
  doi text primary key check (doi = lower(doi) and doi ~ '^10\.[0-9]{4,}/[^[:space:]]+$'),
  openalex_id text,
  csl_json jsonb not null check (jsonb_typeof(csl_json) = 'object'),
  oa jsonb check (jsonb_typeof(oa) = 'object'),
  source text not null check (source in ('crossref', 'openalex', 'doi')),
  fetched_at timestamptz not null default now()
);

create table public.rms_scholar_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null,
  searches int not null check (searches between 1 and 30),
  primary key (user_id, day)
);

alter table public.rms_work_cache enable row level security;
alter table public.rms_scholar_usage enable row level security;

revoke all on public.rms_work_cache, public.rms_scholar_usage from public, anon, authenticated;
grant select on public.rms_work_cache to authenticated;
grant select, insert, update on public.rms_work_cache to service_role;
create policy rms_work_cache_signed_in on public.rms_work_cache
  for select to authenticated using ((select auth.uid()) is not null);

-- The edge function authenticates the caller before reserving a search.
-- An atomic upsert enforces the limit even across concurrent edge instances.
create function public.rms_take_scholar_search(p_user_id uuid)
returns boolean
language sql
security definer
set search_path = ''
as $$
  with reservation as (
    insert into public.rms_scholar_usage as usage (user_id, day, searches)
    values (p_user_id, (now() at time zone 'Asia/Seoul')::date, 1)
    on conflict (user_id, day) do update set searches = usage.searches + 1
    where usage.searches < 30
    returning 1
  )
  select exists(select 1 from reservation);
$$;
revoke all on function public.rms_take_scholar_search(uuid) from public, anon, authenticated;
grant execute on function public.rms_take_scholar_search(uuid) to service_role;
