-- Lado a Lado: initial schema
--
-- Every object is prefixed with `ladoalado_` so this app can share a Supabase
-- project with others. Nothing here touches tables, functions, triggers or
-- privileges that belong to another app, and nothing is attached to auth.users.
--
-- Access model
--   * Staff (ladoalado_profiles.role = 'staff') read and write everything
--     through RLS.
--   * Clients never read base tables. They go through three SECURITY DEFINER
--     functions (ladoalado_my_account, ladoalado_create_request,
--     ladoalado_update_my_preferences) that decide exactly which fields a
--     beneficiary or a payer may see or change.
--   * Quiz submissions are inserted server-side with the secret key.

-- ───────────────────────────── Types ─────────────────────────────

create type public.ladoalado_user_role as enum ('client', 'staff');
create type public.ladoalado_lead_status as enum
  ('new', 'contacted', 'discovery_booked', 'discovery_done', 'subscribed', 'waitlist', 'lost');
create type public.ladoalado_lead_fit as enum ('qualified', 'waitlist', 'review');
create type public.ladoalado_plan_status as enum ('active', 'paused', 'cancelled');
create type public.ladoalado_encounter_status as enum
  ('scheduled', 'completed', 'cancelled_client', 'cancelled_team');
create type public.ladoalado_request_kind as enum ('book', 'reschedule', 'pause', 'other');
create type public.ladoalado_request_status as enum ('open', 'done');

-- ───────────────────────────── Tables ─────────────────────────────

-- Emails that become staff the first time they sign in.
create table public.ladoalado_staff_emails (
  email text primary key check (email = lower(email))
);

create table public.ladoalado_profiles (
  id uuid primary key references auth.users on delete cascade,
  email text not null,
  full_name text,
  role public.ladoalado_user_role not null default 'client',
  created_at timestamptz not null default now()
);

create table public.ladoalado_companions (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text,
  email text,
  bio text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.ladoalado_clients (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- The person who is accompanied
  full_name text not null,
  phone text,
  email text,
  address text,
  user_id uuid references public.ladoalado_profiles on delete set null,
  -- The person who pays, when different
  payer_name text,
  payer_email text,
  payer_phone text,
  payer_user_id uuid references public.ladoalado_profiles on delete set null,
  -- Subscription
  -- 'discovery' = free first meeting, 'subscription' = regular meetings
  plan text not null default 'none' check (plan in ('none', 'discovery', 'subscription')),
  plan_status public.ladoalado_plan_status not null default 'active',
  plan_started_at date,
  -- Agreed with the client after the first meeting
  frequency text check (frequency in ('biweekly', 'weekly', 'twice_weekly', 'three_plus')),
  encounter_minutes integer not null default 45 check (encounter_minutes between 15 and 240),
  monthly_price numeric(8, 2) check (monthly_price >= 0),
  companion_id uuid references public.ladoalado_companions on delete set null,
  -- Chosen by the accompanied person
  preferences text,
  emergency_contact_name text,
  emergency_contact_phone text,
  share_with_payer boolean not null default false,
  locale text not null default 'pt'
);

create table public.ladoalado_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status public.ladoalado_lead_status not null default 'new',
  fit public.ladoalado_lead_fit not null default 'qualified',
  locale text not null default 'pt',
  requester_type text not null check (requester_type in ('self', 'family', 'other')),
  full_name text not null,
  phone text not null,
  email text,
  contact_method text not null default 'phone' check (contact_method in ('phone', 'whatsapp', 'email')),
  beneficiary_name text,
  beneficiary_aware boolean,
  activities text[] not null default '{}',
  activity_other text,
  zone text not null check (zone in ('igreja', 'alvalade', 'lisboa', 'outside')),
  mobility text not null check (mobility in ('independent', 'slow', 'home', 'assisted')),
  rhythm text not null check (rhythm in
    ('biweekly', 'weekly', 'twice_weekly', 'three_plus', 'unsure', 'discovery', 'two', 'four')),
  time_prefs text[] not null default '{}',
  message text,
  source text,
  consent_at timestamptz not null default now(),
  client_id uuid references public.ladoalado_clients on delete set null
);

create table public.ladoalado_encounters (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  client_id uuid not null references public.ladoalado_clients on delete cascade,
  companion_id uuid references public.ladoalado_companions on delete set null,
  starts_at timestamptz not null,
  duration_minutes integer not null default 45 check (duration_minutes > 0),
  activity text,
  meeting_place text,
  status public.ladoalado_encounter_status not null default 'scheduled',
  -- Door-to-door time actually spent, logged after the encounter (pilot metric).
  actual_minutes integer check (actual_minutes > 0)
);

create table public.ladoalado_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  client_id uuid not null references public.ladoalado_clients on delete cascade,
  created_by uuid references public.ladoalado_profiles on delete set null,
  kind public.ladoalado_request_kind not null,
  preferred_time text,
  message text,
  status public.ladoalado_request_status not null default 'open'
);

-- Internal notes, never exposed to clients.
create table public.ladoalado_notes (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  author_id uuid references public.ladoalado_profiles on delete set null,
  lead_id uuid references public.ladoalado_leads on delete cascade,
  client_id uuid references public.ladoalado_clients on delete cascade,
  body text not null,
  check (lead_id is not null or client_id is not null)
);

create index ladoalado_leads_status_idx on public.ladoalado_leads (status, created_at desc);
create index ladoalado_clients_user_idx on public.ladoalado_clients (user_id);
create index ladoalado_clients_payer_idx on public.ladoalado_clients (payer_user_id);
create index ladoalado_encounters_client_idx on public.ladoalado_encounters (client_id, starts_at desc);
create index ladoalado_encounters_starts_idx on public.ladoalado_encounters (starts_at);
create index ladoalado_requests_status_idx on public.ladoalado_requests (status, created_at desc);
create index ladoalado_notes_lead_idx on public.ladoalado_notes (lead_id, created_at desc);
create index ladoalado_notes_client_idx on public.ladoalado_notes (client_id, created_at desc);

-- ───────────────────────────── Helpers ─────────────────────────────

create function public.ladoalado_is_staff()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.ladoalado_profiles
    where id = (select auth.uid()) and role = 'staff'
  );
$$;

-- Called by the app the first time a signed-in person reaches Lado a Lado.
-- Creates their profile, grants the staff role when pre-approved, and attaches
-- any client record carrying their email. Returns their role.
--
-- Profiles are created here, on demand, and NOT by a trigger on auth.users:
-- in a Supabase project shared with other apps, a trigger would add a profile
-- for every account of every app.
create function public.ladoalado_ensure_profile()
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

  -- Only a confirmed email may be matched against staff and client records.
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

  return v_role;
end;
$$;

-- Staff edits a client's email: attach an existing account with that email.
create function public.ladoalado_link_client_accounts()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.email is distinct from old.email then
    new.user_id := (
      select p.id from public.ladoalado_profiles p where p.email = lower(new.email) limit 1
    );
  end if;
  if tg_op = 'INSERT' or new.payer_email is distinct from old.payer_email then
    new.payer_user_id := (
      select p.id from public.ladoalado_profiles p where p.email = lower(new.payer_email) limit 1
    );
  end if;
  return new;
end;
$$;

create trigger ladoalado_clients_link_accounts
  before insert or update of email, payer_email on public.ladoalado_clients
  for each row execute function public.ladoalado_link_client_accounts();

-- ───────────────────────────── Client-facing API ─────────────────────────────

-- Everything the signed-in person may see, already filtered:
--   beneficiary → own details, encounters, requests
--   payer       → plan summary; encounters only if the beneficiary shares them
create function public.ladoalado_my_account()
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

create function public.ladoalado_create_request(
  p_client_id uuid,
  p_kind public.ladoalado_request_kind,
  p_preferred_time text,
  p_message text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_id uuid;
begin
  if not exists (
    select 1 from public.ladoalado_clients c
    where c.id = p_client_id
      and (c.user_id = (select auth.uid()) or c.payer_user_id = (select auth.uid()))
  ) then
    raise exception 'not allowed' using errcode = '42501';
  end if;

  insert into public.ladoalado_requests (client_id, created_by, kind, preferred_time, message)
  values (p_client_id, (select auth.uid()), p_kind,
          nullif(left(trim(p_preferred_time), 200), ''),
          nullif(left(trim(p_message), 2000), ''))
  returning id into v_id;

  return v_id;
end;
$$;

-- Only the accompanied person can change these, never the payer.
create function public.ladoalado_update_my_preferences(
  p_client_id uuid,
  p_phone text,
  p_preferences text,
  p_emergency_contact_name text,
  p_emergency_contact_phone text,
  p_share_with_payer boolean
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
    share_with_payer = coalesce(p_share_with_payer, false)
  where id = p_client_id and user_id = (select auth.uid());

  if not found then
    raise exception 'not allowed' using errcode = '42501';
  end if;
end;
$$;

-- ───────────────────────────── Row-level security ─────────────────────────────

alter table public.ladoalado_staff_emails enable row level security;
alter table public.ladoalado_profiles enable row level security;
alter table public.ladoalado_companions enable row level security;
alter table public.ladoalado_clients enable row level security;
alter table public.ladoalado_leads enable row level security;
alter table public.ladoalado_encounters enable row level security;
alter table public.ladoalado_requests enable row level security;
alter table public.ladoalado_notes enable row level security;

create policy "ladoalado own profile or staff" on public.ladoalado_profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.ladoalado_is_staff()));

create policy "ladoalado staff manage staff emails" on public.ladoalado_staff_emails
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

create policy "ladoalado staff manage companions" on public.ladoalado_companions
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

create policy "ladoalado staff manage clients" on public.ladoalado_clients
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

create policy "ladoalado staff manage leads" on public.ladoalado_leads
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

create policy "ladoalado staff manage encounters" on public.ladoalado_encounters
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

create policy "ladoalado staff manage requests" on public.ladoalado_requests
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

create policy "ladoalado staff manage notes" on public.ladoalado_notes
  for all to authenticated
  using ((select public.ladoalado_is_staff())) with check ((select public.ladoalado_is_staff()));

-- ───────────────────────────── Grants ─────────────────────────────
-- Listed one by one on purpose: a blanket "all tables in schema public" would
-- change privileges on other apps' objects in a shared project.

revoke all on
  public.ladoalado_staff_emails,
  public.ladoalado_profiles,
  public.ladoalado_companions,
  public.ladoalado_clients,
  public.ladoalado_leads,
  public.ladoalado_encounters,
  public.ladoalado_requests,
  public.ladoalado_notes
from anon, public;

grant select, insert, update, delete on
  public.ladoalado_staff_emails,
  public.ladoalado_profiles,
  public.ladoalado_companions,
  public.ladoalado_clients,
  public.ladoalado_leads,
  public.ladoalado_encounters,
  public.ladoalado_requests,
  public.ladoalado_notes
to authenticated;

grant all on
  public.ladoalado_staff_emails,
  public.ladoalado_profiles,
  public.ladoalado_companions,
  public.ladoalado_clients,
  public.ladoalado_leads,
  public.ladoalado_encounters,
  public.ladoalado_requests,
  public.ladoalado_notes
to service_role;

revoke execute on function
  public.ladoalado_is_staff(),
  public.ladoalado_ensure_profile(),
  public.ladoalado_link_client_accounts(),
  public.ladoalado_my_account(),
  public.ladoalado_create_request(uuid, public.ladoalado_request_kind, text, text),
  public.ladoalado_update_my_preferences(uuid, text, text, text, text, boolean)
from public, anon;

grant execute on function
  public.ladoalado_is_staff(),
  public.ladoalado_ensure_profile(),
  public.ladoalado_my_account(),
  public.ladoalado_create_request(uuid, public.ladoalado_request_kind, text, text),
  public.ladoalado_update_my_preferences(uuid, text, text, text, text, boolean)
to authenticated;
