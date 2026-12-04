-- Sésame: the admin space (admin.allosesame.com).
--
-- What this adds:
--   1. Home helpers ("intervenants", the ladoalado_companions table) can sign
--      in. Their account is matched on their e-mail, like a client's.
--   2. Visit reports: after each visit the helper writes what was done. The
--      client reads the published ones in the client space.
--   3. Tasks for the team, and the alerts the team chose to ignore.
--   4. Two fields on a client: the offer they are on, and how to get in.
--
-- Access model (unchanged in spirit)
--   * Staff read and write every table through RLS.
--   * Helpers and clients never read tables. They go through SECURITY DEFINER
--     functions that decide what each of them may see:
--       helper → the clients they visit, with only what the visit needs
--                (never the payer, the price or the e-mail), and the reports
--                about those clients;
--       client → their own published reports, without the team's notes.
--
-- Run this file BEFORE deploying the code that goes with it.
-- Safe to run more than once.

-- ───────────────────────────── 1. Helpers can sign in ─────────────────────────────

alter table public.ladoalado_companions
  add column if not exists user_id uuid references public.ladoalado_profiles on delete set null;

create index if not exists ladoalado_companions_user_idx on public.ladoalado_companions (user_id);

-- Staff edits a helper's e-mail: attach the account that already has it.
create or replace function public.ladoalado_link_companion_account()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.email is distinct from old.email then
    new.email := nullif(lower(trim(new.email)), '');
    new.user_id := (
      select p.id from public.ladoalado_profiles p where p.email = new.email limit 1
    );
  end if;
  return new;
end;
$$;

drop trigger if exists ladoalado_companions_link_account on public.ladoalado_companions;
create trigger ladoalado_companions_link_account
  before insert or update of email on public.ladoalado_companions
  for each row execute function public.ladoalado_link_companion_account();

-- Helpers who already signed in (as a client, for instance).
update public.ladoalado_companions k
set user_id = p.id
from public.ladoalado_profiles p
where k.user_id is null and k.email is not null and lower(trim(k.email)) = p.email;

-- First visit of a signed-in person: also attach the helper record with their e-mail.
create or replace function public.ladoalado_ensure_profile()
returns public.ladoalado_user_role
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid := (select auth.uid());
  v_email text;
  v_role public.ladoalado_user_role;
begin
  if v_id is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select p.role into v_role from public.ladoalado_profiles p where p.id = v_id;
  if found then
    return v_role;
  end if;

  -- Only a confirmed email may be matched against staff, helper and client records.
  select lower(u.email) into v_email
  from auth.users u
  where u.id = v_id and u.email_confirmed_at is not null;
  if v_email is null then
    return 'client';
  end if;

  v_role := case
    when exists (select 1 from public.ladoalado_staff_emails s where s.email = v_email)
      then 'staff'::public.ladoalado_user_role
    else 'client'::public.ladoalado_user_role
  end;

  insert into public.ladoalado_profiles (id, email, role)
  values (v_id, v_email, v_role)
  on conflict (id) do nothing;

  update public.ladoalado_clients set user_id = v_id
  where user_id is null and lower(email) = v_email;

  update public.ladoalado_clients set payer_user_id = v_id
  where payer_user_id is null and lower(payer_email) = v_email;

  update public.ladoalado_companions set user_id = v_id
  where user_id is null and lower(email) = v_email;

  return v_role;
end;
$$;

-- ───────────────────────────── 2. Clients ─────────────────────────────

alter table public.ladoalado_clients
  -- Which of the three offers the client is on.
  add column if not exists offer text,
  -- How to get in: door code, floor, where the key is. Shown to the helper.
  add column if not exists access_notes text,
  -- The person visited agrees that the payer reads the visit reports.
  add column if not exists share_reports_with_payer boolean not null default false;

alter table public.ladoalado_clients
  drop constraint if exists ladoalado_clients_offer_check;

alter table public.ladoalado_clients
  add constraint ladoalado_clients_offer_check check (offer is null or offer in
    ('compagnie-ponctuelle', 'compagnie-hebdomadaire', 'aide-a-domicile'));

-- Clients created from a request keep the offer that was asked for.
update public.ladoalado_clients c
set offer = l.offer
from public.ladoalado_leads l
where l.client_id = c.id and c.offer is null and l.offer is not null and l.offer <> 'unsure';

-- ───────────────────────────── 3. Tables ─────────────────────────────

create table if not exists public.ladoalado_reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  client_id uuid not null references public.ladoalado_clients on delete cascade,
  -- One report per visit. A report can also stand alone (a visit that was never planned).
  encounter_id uuid unique references public.ladoalado_encounters on delete set null,
  -- The helper who made the visit.
  companion_id uuid references public.ladoalado_companions on delete set null,
  -- The account that wrote it (the helper, or staff on their behalf).
  author_id uuid references public.ladoalado_profiles on delete set null,
  visit_date date not null,
  duration_minutes integer check (duration_minutes is null or duration_minutes between 5 and 1440),
  -- Service slugs from src/content/services.ts. The site validates them.
  services text[] not null default '{}',
  mood text check (mood is null or mood in ('very_good', 'good', 'tired', 'low')),
  -- What the client reads.
  summary text not null check (length(summary) between 1 and 6000),
  -- For the team only. Never sent to the client.
  internal_note text,
  -- The helper asks staff to look at something. Opens an alert until handled.
  needs_attention boolean not null default false,
  attention_handled_at timestamptz,
  -- A draft is only seen by its author and staff.
  status text not null default 'published' check (status in ('draft', 'published')),
  published_at timestamptz
);

create index if not exists ladoalado_reports_client_idx
  on public.ladoalado_reports (client_id, visit_date desc);
create index if not exists ladoalado_reports_companion_idx
  on public.ladoalado_reports (companion_id, visit_date desc);
create index if not exists ladoalado_reports_attention_idx
  on public.ladoalado_reports (created_at) where needs_attention and attention_handled_at is null;

create table if not exists public.ladoalado_tasks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (length(title) between 1 and 300),
  due date,
  done boolean not null default false,
  done_at timestamptz,
  client_id uuid references public.ladoalado_clients on delete cascade,
  lead_id uuid references public.ladoalado_leads on delete cascade,
  created_by uuid references public.ladoalado_profiles on delete set null
);

create index if not exists ladoalado_tasks_open_idx on public.ladoalado_tasks (done, due);
create index if not exists ladoalado_tasks_client_idx on public.ladoalado_tasks (client_id);

-- Alerts are computed by the app from the data, so they always match it. This
-- only remembers the ones the team chose to ignore: `key` is "<rule>:<record id>".
create table if not exists public.ladoalado_alert_dismissals (
  key text primary key check (length(key) between 3 and 200),
  created_at timestamptz not null default now(),
  dismissed_by uuid references public.ladoalado_profiles on delete set null
);

alter table public.ladoalado_reports enable row level security;
alter table public.ladoalado_tasks enable row level security;
alter table public.ladoalado_alert_dismissals enable row level security;

drop policy if exists "ladoalado staff manage reports" on public.ladoalado_reports;
create policy "ladoalado staff manage reports" on public.ladoalado_reports
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

drop policy if exists "ladoalado staff manage tasks" on public.ladoalado_tasks;
create policy "ladoalado staff manage tasks" on public.ladoalado_tasks
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

drop policy if exists "ladoalado staff manage alert dismissals" on public.ladoalado_alert_dismissals;
create policy "ladoalado staff manage alert dismissals" on public.ladoalado_alert_dismissals
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

revoke all on
  public.ladoalado_reports,
  public.ladoalado_tasks,
  public.ladoalado_alert_dismissals
from anon, public;

grant select, insert, update, delete on
  public.ladoalado_reports,
  public.ladoalado_tasks,
  public.ladoalado_alert_dismissals
to authenticated;

grant all on
  public.ladoalado_reports,
  public.ladoalado_tasks,
  public.ladoalado_alert_dismissals
to service_role;

-- ───────────────────────────── 4. Who is signed in ─────────────────────────────

-- The helper record of the signed-in person, when they have one and it is active.
create or replace function public.ladoalado_my_companion_id()
returns uuid
language sql stable security definer set search_path = ''
as $$
  select k.id
  from public.ladoalado_companions k
  where k.user_id = (select auth.uid()) and k.active
  order by k.created_at
  limit 1;
$$;

-- What the admin space needs to know about the signed-in person. Null before
-- their profile exists (the app creates it first with ladoalado_ensure_profile).
create or replace function public.ladoalado_whoami()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'role', p.role,
    'full_name', coalesce(nullif(trim(p.full_name), ''), k.full_name),
    'companion_id', k.id
  )
  from public.ladoalado_profiles p
  left join public.ladoalado_companions k on k.id = (select public.ladoalado_my_companion_id())
  where p.id = (select auth.uid());
$$;

-- A helper sees a client while they are their regular helper, and for three
-- months around a visit: long enough to write the report, not for ever.
create or replace function public.ladoalado_can_see_client(p_client_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select
    (select public.ladoalado_is_staff())
    or exists (
      select 1 from public.ladoalado_clients c
      where c.id = p_client_id
        and c.companion_id = (select public.ladoalado_my_companion_id())
    )
    or exists (
      select 1 from public.ladoalado_encounters e
      where e.client_id = p_client_id
        and e.companion_id = (select public.ladoalado_my_companion_id())
        and e.starts_at > now() - interval '90 days'
    );
$$;

-- What a helper needs to make a visit. No payer, no price, no e-mail.
create or replace function public.ladoalado_client_card(p_client_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'full_name', c.full_name,
    'phone', c.phone,
    'address', c.address,
    'access_notes', c.access_notes,
    'preferences', c.preferences,
    'emergency_contact_name', c.emergency_contact_name,
    'emergency_contact_phone', c.emergency_contact_phone,
    'offer', c.offer
  )
  from public.ladoalado_clients c
  where c.id = p_client_id;
$$;

-- ───────────────────────────── 5. The helper's space ─────────────────────────────

-- The helper's day: visits from today on, visits without a report yet, and the
-- clients a report can be written for. Null for someone who is not a helper.
create or replace function public.ladoalado_companion_agenda()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with me as (select public.ladoalado_my_companion_id() as id)
  select case when (select id from me) is null then null else jsonb_build_object(
    'companion', (
      select jsonb_build_object('id', k.id, 'full_name', k.full_name)
      from public.ladoalado_companions k where k.id = (select id from me)
    ),
    'upcoming', (
      select coalesce(jsonb_agg(x.item order by x.starts_at), '[]'::jsonb)
      from (
        select e.starts_at, jsonb_build_object(
          'id', e.id,
          'starts_at', e.starts_at,
          'duration_minutes', e.duration_minutes,
          'activity', e.activity,
          'meeting_place', e.meeting_place,
          'status', e.status,
          'has_report', exists (select 1 from public.ladoalado_reports r where r.encounter_id = e.id),
          'client', public.ladoalado_client_card(e.client_id)
        ) as item
        from public.ladoalado_encounters e
        where e.companion_id = (select id from me)
          and e.status in ('scheduled', 'completed')
          -- From the start of today in France.
          and e.starts_at >= (date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')
          and e.starts_at < now() + interval '30 days'
      ) x
    ),
    'to_report', (
      select coalesce(jsonb_agg(x.item order by x.starts_at desc), '[]'::jsonb)
      from (
        select e.starts_at, jsonb_build_object(
          'id', e.id,
          'starts_at', e.starts_at,
          'duration_minutes', e.duration_minutes,
          'activity', e.activity,
          'status', e.status,
          'client', jsonb_build_object('id', c.id, 'full_name', c.full_name)
        ) as item
        from public.ladoalado_encounters e
        join public.ladoalado_clients c on c.id = e.client_id
        where e.companion_id = (select id from me)
          and e.status in ('scheduled', 'completed')
          and e.starts_at <= now()
          and e.starts_at > now() - interval '30 days'
          and not exists (select 1 from public.ladoalado_reports r where r.encounter_id = e.id)
      ) x
    ),
    'clients', (
      select coalesce(jsonb_agg(x.item order by x.full_name), '[]'::jsonb)
      from (
        select c.full_name, jsonb_build_object(
          'id', c.id,
          'full_name', c.full_name,
          'address', c.address,
          'phone', c.phone,
          'regular', c.companion_id = (select id from me),
          'next_at', (
            select min(e.starts_at) from public.ladoalado_encounters e
            where e.client_id = c.id and e.companion_id = (select id from me)
              and e.status = 'scheduled' and e.starts_at >= now()
          ),
          'last_report_on', (
            select max(r.visit_date) from public.ladoalado_reports r
            where r.client_id = c.id and r.status = 'published'
          )
        ) as item
        from public.ladoalado_clients c
        where (select public.ladoalado_can_see_client(c.id))
      ) x
    )
  ) end;
$$;

-- One client, as the helper sees them. Null when the helper does not visit them.
create or replace function public.ladoalado_companion_client(p_client_id uuid)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when (select public.ladoalado_my_companion_id()) is null
      or not (select public.ladoalado_can_see_client(p_client_id))
    then null
    else public.ladoalado_client_card(p_client_id) || jsonb_build_object(
      'encounters', (
        select coalesce(jsonb_agg(jsonb_build_object(
          'id', e.id,
          'starts_at', e.starts_at,
          'duration_minutes', e.duration_minutes,
          'activity', e.activity,
          'meeting_place', e.meeting_place,
          'status', e.status,
          'has_report', exists (select 1 from public.ladoalado_reports r where r.encounter_id = e.id)
        ) order by e.starts_at desc), '[]'::jsonb)
        from public.ladoalado_encounters e
        where e.client_id = p_client_id
          and e.companion_id = (select public.ladoalado_my_companion_id())
          and e.starts_at > now() - interval '90 days'
      )
    )
  end;
$$;

-- ───────────────────────────── 6. Reports ─────────────────────────────

-- Reports, for staff (all of them) and helpers (those about the clients they
-- visit, so a helper reads what a colleague wrote before them). Drafts are only
-- returned to their helper and to staff.
create or replace function public.ladoalado_team_reports(
  p_id uuid default null,
  p_client_id uuid default null,
  p_companion_id uuid default null,
  p_flagged boolean default false,
  p_limit integer default 20,
  p_offset integer default 0
)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with me as (
    select public.ladoalado_my_companion_id() as id, public.ladoalado_is_staff() as staff
  ),
  visible as (
    select r.*
    from public.ladoalado_reports r, me
    where (p_id is null or r.id = p_id)
      and (p_client_id is null or r.client_id = p_client_id)
      and (p_companion_id is null or r.companion_id = p_companion_id)
      and (not coalesce(p_flagged, false) or (r.needs_attention and r.attention_handled_at is null))
      and (
        me.staff
        or (me.id is not null and r.companion_id = me.id)
        or (me.id is not null and r.status = 'published' and public.ladoalado_can_see_client(r.client_id))
      )
  )
  select jsonb_build_object(
    'total', (select count(*) from visible),
    'items', (
      select coalesce(jsonb_agg(x.item order by x.visit_date desc, x.created_at desc), '[]'::jsonb)
      from (
        select v.visit_date, v.created_at, jsonb_build_object(
          'id', v.id,
          'created_at', v.created_at,
          'updated_at', v.updated_at,
          'client_id', v.client_id,
          'client_name', c.full_name,
          'encounter_id', v.encounter_id,
          'companion_id', v.companion_id,
          'companion_name', k.full_name,
          'visit_date', v.visit_date,
          'duration_minutes', v.duration_minutes,
          'services', v.services,
          'mood', v.mood,
          'summary', v.summary,
          'internal_note', v.internal_note,
          'needs_attention', v.needs_attention,
          'attention_handled_at', v.attention_handled_at,
          'status', v.status,
          'published_at', v.published_at,
          'can_edit', (select staff from me) or v.companion_id = (select id from me)
        ) as item
        from visible v
        join public.ladoalado_clients c on c.id = v.client_id
        left join public.ladoalado_companions k on k.id = v.companion_id
        order by v.visit_date desc, v.created_at desc
        limit greatest(1, least(coalesce(p_limit, 20), 100))
        offset greatest(coalesce(p_offset, 0), 0)
      ) x
    )
  );
$$;

-- Creates a report (p_id null) or changes one. A helper writes for the clients
-- they visit and only changes their own reports; staff do both for anyone.
-- Writing the report of a visit that has started marks the visit as done.
create or replace function public.ladoalado_save_report(
  p_id uuid,
  p_client_id uuid,
  p_encounter_id uuid,
  p_companion_id uuid,
  p_visit_date date,
  p_duration_minutes integer,
  p_services text[],
  p_mood text,
  p_summary text,
  p_internal_note text,
  p_needs_attention boolean,
  p_publish boolean
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_me uuid := (select auth.uid());
  v_staff boolean := (select public.ladoalado_is_staff());
  v_companion uuid := (select public.ladoalado_my_companion_id());
  v_client uuid := p_client_id;
  v_enc public.ladoalado_encounters;
  v_old public.ladoalado_reports;
  v_id uuid;
  v_summary text := nullif(left(trim(coalesce(p_summary, '')), 6000), '');
  v_note text := nullif(left(trim(coalesce(p_internal_note, '')), 4000), '');
  v_services text[] := coalesce(p_services[1:20], '{}');
  v_flag boolean := coalesce(p_needs_attention, false);
  v_publish boolean := coalesce(p_publish, true);
begin
  if v_me is null or not (v_staff or v_companion is not null) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_summary is null then
    raise exception 'summary required' using errcode = '22023';
  end if;

  if p_id is not null then
    select * into v_old from public.ladoalado_reports where id = p_id;
    if not found then
      raise exception 'report not found' using errcode = 'P0002';
    end if;
    if not v_staff and v_old.companion_id is distinct from v_companion then
      raise exception 'not allowed' using errcode = '42501';
    end if;

    update public.ladoalado_reports set
      visit_date = coalesce(p_visit_date, visit_date),
      duration_minutes = p_duration_minutes,
      services = v_services,
      mood = nullif(p_mood, ''),
      summary = v_summary,
      internal_note = v_note,
      needs_attention = v_flag,
      -- Raising the flag again reopens it.
      attention_handled_at = case when v_flag and needs_attention then attention_handled_at else null end,
      companion_id = case when v_staff and p_companion_id is not null then p_companion_id else companion_id end,
      status = case when v_publish then 'published' else 'draft' end,
      published_at = case when v_publish then coalesce(published_at, now()) else null end,
      updated_at = now()
    where id = p_id;
    return p_id;
  end if;

  if p_encounter_id is not null then
    select * into v_enc from public.ladoalado_encounters where id = p_encounter_id;
    if not found then
      raise exception 'visit not found' using errcode = 'P0002';
    end if;
    if not v_staff and v_enc.companion_id is distinct from v_companion then
      raise exception 'not allowed' using errcode = '42501';
    end if;
    v_client := v_enc.client_id;
  end if;

  if v_client is null then
    raise exception 'client required' using errcode = '22023';
  end if;
  if not (select public.ladoalado_can_see_client(v_client)) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  insert into public.ladoalado_reports (
    client_id, encounter_id, companion_id, author_id, visit_date, duration_minutes,
    services, mood, summary, internal_note, needs_attention, status, published_at
  )
  values (
    v_client,
    p_encounter_id,
    case when v_staff then coalesce(p_companion_id, v_enc.companion_id, v_companion) else v_companion end,
    v_me,
    coalesce(
      p_visit_date,
      (v_enc.starts_at at time zone 'Europe/Paris')::date,
      (now() at time zone 'Europe/Paris')::date
    ),
    coalesce(p_duration_minutes, v_enc.duration_minutes),
    v_services,
    nullif(p_mood, ''),
    v_summary,
    v_note,
    v_flag,
    case when v_publish then 'published' else 'draft' end,
    case when v_publish then now() end
  )
  returning id into v_id;

  if p_encounter_id is not null and v_enc.status = 'scheduled' and v_enc.starts_at <= now() then
    update public.ladoalado_encounters
    set status = 'completed', actual_minutes = coalesce(actual_minutes, p_duration_minutes)
    where id = p_encounter_id;
  end if;

  return v_id;
end;
$$;

-- ───────────────────────────── 7. The client space ─────────────────────────────

-- The published reports of one client record, newest first, page by page.
--   beneficiary → always
--   payer       → only when the beneficiary agreed to share the reports
-- Never returns the team's notes or the attention flag.
create or replace function public.ladoalado_my_reports(
  p_client_id uuid,
  p_limit integer default 10,
  p_offset integer default 0
)
returns jsonb
language sql stable security definer set search_path = ''
as $$
  with allowed as (
    select c.id
    from public.ladoalado_clients c
    where c.id = p_client_id
      and (
        c.user_id = (select auth.uid())
        or (c.payer_user_id = (select auth.uid()) and c.share_reports_with_payer)
      )
  ),
  visible as (
    select r.*
    from public.ladoalado_reports r
    where r.client_id in (select id from allowed) and r.status = 'published'
  )
  select jsonb_build_object(
    'total', (select count(*) from visible),
    'items', (
      select coalesce(jsonb_agg(x.item order by x.visit_date desc, x.created_at desc), '[]'::jsonb)
      from (
        select v.visit_date, v.created_at, jsonb_build_object(
          'id', v.id,
          'visit_date', v.visit_date,
          'duration_minutes', v.duration_minutes,
          'services', v.services,
          'mood', v.mood,
          'summary', v.summary,
          'companion_name', k.full_name
        ) as item
        from visible v
        left join public.ladoalado_companions k on k.id = v.companion_id
        order by v.visit_date desc, v.created_at desc
        limit greatest(1, least(coalesce(p_limit, 10), 50))
        offset greatest(coalesce(p_offset, 0), 0)
      ) x
    )
  );
$$;

-- The client space also needs to know whether the reports are shared.
create or replace function public.ladoalado_my_account()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select coalesce(jsonb_agg(t.item order by t.created_at), '[]'::jsonb)
  from (
    select
      c.created_at,
      jsonb_build_object(
        'id', c.id,
        'relation', case when c.user_id = (select auth.uid()) then 'beneficiary' else 'payer' end,
        'full_name', c.full_name,
        'plan', c.plan,
        'plan_status', c.plan_status,
        'frequency', c.frequency,
        'encounter_minutes', c.encounter_minutes,
        'monthly_price', c.monthly_price,
        'share_with_payer', c.share_with_payer,
        'share_reports_with_payer', c.share_reports_with_payer,
        'companion', (
          select jsonb_build_object('full_name', k.full_name, 'bio', k.bio)
          from public.ladoalado_companions k where k.id = c.companion_id
        ),
        'details', case when c.user_id = (select auth.uid()) then jsonb_build_object(
          'phone', c.phone,
          'preferences', c.preferences,
          'emergency_contact_name', c.emergency_contact_name,
          'emergency_contact_phone', c.emergency_contact_phone,
          'has_payer', c.payer_email is not null or c.payer_name is not null
        ) end,
        'encounters', case when c.user_id = (select auth.uid()) or c.share_with_payer then (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', e.id,
            'starts_at', e.starts_at,
            'duration_minutes', e.duration_minutes,
            'activity', e.activity,
            'meeting_place', e.meeting_place,
            'status', e.status,
            'companion_name', (
              select k.full_name from public.ladoalado_companions k where k.id = e.companion_id
            )
          ) order by e.starts_at desc), '[]'::jsonb)
          from public.ladoalado_encounters e where e.client_id = c.id
        ) end,
        'requests', (
          select coalesce(jsonb_agg(jsonb_build_object(
            'id', r.id,
            'created_at', r.created_at,
            'kind', r.kind,
            'preferred_time', r.preferred_time,
            'message', r.message,
            'status', r.status
          ) order by r.created_at desc), '[]'::jsonb)
          from public.ladoalado_requests r
          where r.client_id = c.id and r.created_by = (select auth.uid())
        )
      ) as item
    from public.ladoalado_clients c
    where c.user_id = (select auth.uid()) or c.payer_user_id = (select auth.uid())
  ) t;
$$;

-- The preferences form gains one choice: share the reports with the payer.
-- The new argument has a default, so the previous version of the site keeps working.
drop function if exists public.ladoalado_update_my_preferences(uuid, text, text, text, text, boolean);

create or replace function public.ladoalado_update_my_preferences(
  p_client_id uuid,
  p_phone text,
  p_preferences text,
  p_emergency_contact_name text,
  p_emergency_contact_phone text,
  p_share_with_payer boolean,
  p_share_reports_with_payer boolean default null
)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  update public.ladoalado_clients set
    phone = nullif(left(trim(p_phone), 40), ''),
    preferences = nullif(left(trim(p_preferences), 2000), ''),
    emergency_contact_name = nullif(left(trim(p_emergency_contact_name), 120), ''),
    emergency_contact_phone = nullif(left(trim(p_emergency_contact_phone), 40), ''),
    share_with_payer = coalesce(p_share_with_payer, false),
    share_reports_with_payer = coalesce(p_share_reports_with_payer, share_reports_with_payer)
  where id = p_client_id and user_id = (select auth.uid());

  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- ───────────────────────────── 8. Administrators ─────────────────────────────

-- Gives or removes the staff role for an e-mail, whether or not that person
-- has signed in yet. Nobody can remove their own access.
create or replace function public.ladoalado_set_staff(p_email text, p_staff boolean)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
begin
  if not (select public.ladoalado_is_staff()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if v_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  if p_staff then
    insert into public.ladoalado_staff_emails (email) values (v_email) on conflict do nothing;
    update public.ladoalado_profiles set role = 'staff' where email = v_email;
  else
    if exists (
      select 1 from public.ladoalado_profiles p
      where p.id = (select auth.uid()) and p.email = v_email
    ) then
      raise exception 'cannot remove yourself' using errcode = '22023';
    end if;
    delete from public.ladoalado_staff_emails where email = v_email;
    update public.ladoalado_profiles set role = 'client' where email = v_email;
  end if;
end;
$$;

-- ───────────────────────────── 9. Grants ─────────────────────────────

-- Helpers used inside the functions above, never called by the site.
revoke execute on function
  public.ladoalado_link_companion_account(),
  public.ladoalado_can_see_client(uuid),
  public.ladoalado_client_card(uuid)
from public, anon, authenticated;

revoke execute on function
  public.ladoalado_ensure_profile(),
  public.ladoalado_my_companion_id(),
  public.ladoalado_whoami(),
  public.ladoalado_companion_agenda(),
  public.ladoalado_companion_client(uuid),
  public.ladoalado_team_reports(uuid, uuid, uuid, boolean, integer, integer),
  public.ladoalado_save_report(uuid, uuid, uuid, uuid, date, integer, text[], text, text, text, boolean, boolean),
  public.ladoalado_my_reports(uuid, integer, integer),
  public.ladoalado_my_account(),
  public.ladoalado_update_my_preferences(uuid, text, text, text, text, boolean, boolean),
  public.ladoalado_set_staff(text, boolean)
from public, anon;

grant execute on function
  public.ladoalado_ensure_profile(),
  public.ladoalado_my_companion_id(),
  public.ladoalado_whoami(),
  public.ladoalado_companion_agenda(),
  public.ladoalado_companion_client(uuid),
  public.ladoalado_team_reports(uuid, uuid, uuid, boolean, integer, integer),
  public.ladoalado_save_report(uuid, uuid, uuid, uuid, date, integer, text[], text, text, text, boolean, boolean),
  public.ladoalado_my_reports(uuid, integer, integer),
  public.ladoalado_my_account(),
  public.ladoalado_update_my_preferences(uuid, text, text, text, text, boolean, boolean),
  public.ladoalado_set_staff(text, boolean)
to authenticated;
