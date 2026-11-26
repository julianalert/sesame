-- Lado a Lado: flexible plans
--
-- The offer is no longer "two or four meetings a month". After the free first
-- meeting, each client agrees a rhythm (every two weeks up to several times a
-- week), a meeting length (45 minutes to 3 hours) and a monthly price.
--
-- For a database created before this change. Safe to run more than once.

-- 1. New fields on the client record.
alter table public.ladoalado_clients
  add column if not exists frequency text,
  add column if not exists encounter_minutes integer not null default 45,
  add column if not exists monthly_price numeric(8, 2);

alter table public.ladoalado_clients
  drop constraint if exists ladoalado_clients_frequency_check,
  drop constraint if exists ladoalado_clients_encounter_minutes_check,
  drop constraint if exists ladoalado_clients_monthly_price_check;

alter table public.ladoalado_clients
  add constraint ladoalado_clients_frequency_check
    check (frequency in ('biweekly', 'weekly', 'twice_weekly', 'three_plus')),
  add constraint ladoalado_clients_encounter_minutes_check
    check (encounter_minutes between 15 and 240),
  add constraint ladoalado_clients_monthly_price_check
    check (monthly_price >= 0);

-- 2. The plan becomes: none, discovery (free first meeting) or subscription.
alter table public.ladoalado_clients
  drop constraint if exists ladoalado_clients_plan_check;
alter table public.ladoalado_clients alter column plan drop default;
alter table public.ladoalado_clients alter column plan type text using plan::text;

-- Clients on the old plans keep the same rhythm: 2 a month = every two weeks,
-- 4 a month = once a week.
update public.ladoalado_clients
set frequency = coalesce(frequency, case plan when 'two' then 'biweekly' when 'four' then 'weekly' end),
    plan = 'subscription'
where plan in ('two', 'four');

alter table public.ladoalado_clients alter column plan set default 'none';
alter table public.ladoalado_clients
  add constraint ladoalado_clients_plan_check check (plan in ('none', 'discovery', 'subscription'));

drop type if exists public.ladoalado_plan;

-- 3. The client space also shows the rhythm, length and price.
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

revoke execute on function public.ladoalado_my_account() from public, anon;
grant execute on function public.ladoalado_my_account() to authenticated;
