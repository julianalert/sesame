-- Audience measurement, kept in house: who visits the site, how far they go
-- in the contact form, and how many requests come out of it.
--
-- Nothing here identifies a person. `visitor` is a hash of the day, the IP
-- address and the browser, computed by the app with a secret: it changes every
-- day, so a person cannot be followed from one day to the next, and neither
-- the IP address nor the browser is stored. No cookie is involved.
--
-- Events are written server-side with the secret key. Staff read them through
-- ladoalado_audience(), which only returns counts.
--
-- Safe to run more than once.

create table if not exists public.ladoalado_events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  visitor text not null,
  -- pageview: a page of the public site was shown
  -- quiz_step: a step of the contact form was shown
  -- lead: the contact form was sent and stored
  name text not null check (name in ('pageview', 'quiz_step', 'lead')),
  path text,
  step text check (step is null or step in
    ('who', 'offer', 'activities', 'zone', 'mobility', 'rhythm', 'time', 'contact')),
  -- utm_source, or the site the visitor came from. Null for a direct visit.
  source text,
  device text check (device is null or device in ('mobile', 'desktop'))
);

create index if not exists ladoalado_events_created_idx on public.ladoalado_events (created_at);

alter table public.ladoalado_events enable row level security;

drop policy if exists "ladoalado staff read events" on public.ladoalado_events;
create policy "ladoalado staff read events" on public.ladoalado_events
  for select to authenticated
  using ((select public.ladoalado_is_staff()));

revoke all on public.ladoalado_events from anon, public;
grant select on public.ladoalado_events to authenticated;
grant all on public.ladoalado_events to service_role;

-- Everything the audience page shows for a period, as counts.
--
-- A visitor is one hash, so one person on one day. `depth` is how far that
-- visitor went: 0 = only read pages, 1 to 8 = the furthest step of the contact
-- form they saw, 9 = sent the form. `depths[i]` counts the visitors who went at
-- least that far, which keeps the funnel decreasing even though the "rhythm"
-- step is skipped for a one-off request.
--
-- Runs with the caller's rights: row-level security gives staff the rows and
-- everyone else zeros.
create or replace function public.ladoalado_audience(p_from timestamptz, p_to timestamptz)
returns jsonb
language sql stable set search_path = ''
as $$
  with ev as (
    select
      e.visitor, e.name, e.path, e.source, e.device, e.created_at,
      (e.created_at at time zone 'Europe/Paris')::date as day,
      case
        when e.name = 'lead' then 9
        when e.name = 'quiz_step' then coalesce(array_position(
          array['who', 'offer', 'activities', 'zone', 'mobility', 'rhythm', 'time', 'contact'], e.step), 0)
        else 0
      end as depth
    from public.ladoalado_events e
    where e.created_at >= p_from and e.created_at < p_to
  ),
  v as (
    select
      ev.visitor,
      min(ev.day) as day,
      count(*) filter (where ev.name = 'pageview') as views,
      max(ev.depth) as depth,
      -- Where the visitor came from: the first thing we learned that day.
      coalesce((array_agg(ev.source order by ev.created_at) filter (where ev.source is not null))[1], '') as source,
      coalesce((array_agg(ev.device order by ev.created_at) filter (where ev.device is not null))[1], '') as device
    from ev
    group by ev.visitor
  )
  select jsonb_build_object(
    'since', (select min(e.created_at) from public.ladoalado_events e),
    'visitors', (select count(*) from v),
    'pageviews', (select coalesce(sum(v.views), 0) from v),
    'depths', (
      select jsonb_agg((select count(*) from v where v.depth >= s.i) order by s.i)
      from generate_series(1, 9) as s(i)
    ),
    'days', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', d.day, 'visitors', d.visitors, 'leads', d.leads) order by d.day), '[]'::jsonb)
      from (
        select v.day, count(*) as visitors, count(*) filter (where v.depth = 9) as leads
        from v group by v.day
      ) d
    ),
    'pages', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'path', p.path, 'visitors', p.visitors, 'views', p.views)
        order by p.visitors desc, p.views desc, p.path), '[]'::jsonb)
      from (
        select ev.path, count(distinct ev.visitor) as visitors, count(*) as views
        from ev
        where ev.name = 'pageview' and ev.path is not null
        group by ev.path
        order by 2 desc, 3 desc, 1
        limit 15
      ) p
    ),
    'sources', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'source', s.source, 'visitors', s.visitors, 'forms', s.forms, 'leads', s.leads)
        order by s.visitors desc, s.source), '[]'::jsonb)
      from (
        select
          v.source,
          count(*) as visitors,
          count(*) filter (where v.depth >= 1) as forms,
          count(*) filter (where v.depth = 9) as leads
        from v
        group by v.source
        order by 2 desc, 1
        limit 12
      ) s
    ),
    'devices', (
      select coalesce(jsonb_object_agg(d.device, d.visitors), '{}'::jsonb)
      from (select v.device, count(*) as visitors from v where v.device <> '' group by v.device) d
    ),
    -- What became of the requests received in the period, by current status.
    'leads', (
      select coalesce(jsonb_object_agg(l.status, l.n), '{}'::jsonb)
      from (
        select x.status::text as status, count(*) as n
        from public.ladoalado_leads x
        where x.created_at >= p_from and x.created_at < p_to
        group by x.status
      ) l
    )
  );
$$;

revoke execute on function public.ladoalado_audience(timestamptz, timestamptz) from public, anon;
grant execute on function public.ladoalado_audience(timestamptz, timestamptz) to authenticated;
