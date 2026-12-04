-- The app now sends the sign-in e-mail itself (through Resend) instead of
-- leaving it to Supabase. Supabase used to cap how many of those e-mails go
-- out; this does it in its place, so the sign-in form cannot be used to flood
-- someone's mailbox or to send e-mails in bulk.
--
-- One row per sign-in e-mail sent, kept one day: the address, and a hash of
-- the day and the IP address of who asked (it changes every day and cannot be
-- turned back into an IP address).
--
-- Only the server reads and writes this, with the secret key: row level
-- security is on and no policy opens the table to anyone else.
--
-- Safe to run more than once.

create table if not exists public.ladoalado_login_links (
  id bigint generated always as identity primary key,
  email text not null,
  ip_hash text,
  created_at timestamptz not null default now()
);

create index if not exists ladoalado_login_links_email_idx on public.ladoalado_login_links (email, created_at desc);
create index if not exists ladoalado_login_links_created_idx on public.ladoalado_login_links (created_at);

alter table public.ladoalado_login_links enable row level security;
revoke all on table public.ladoalado_login_links from anon, authenticated;

-- May a sign-in e-mail go to this address now? Answers and, when it may,
-- writes the row down in the same call:
--   'send'  → yes;
--   'wait'  → one went to this address less than a minute ago;
--   'limit' → too many in the last hour (5 per address, 10 per asker), or
--             300 in a day for the whole site.
create or replace function public.ladoalado_login_request(p_email text, p_ip_hash text default null)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_ip text := nullif(trim(coalesce(p_ip_hash, '')), '');
begin
  if v_email = '' then
    return 'limit';
  end if;

  delete from public.ladoalado_login_links where created_at < now() - interval '1 day';

  if exists (
    select 1 from public.ladoalado_login_links
    where email = v_email and created_at > now() - interval '1 minute'
  ) then
    return 'wait';
  end if;

  if (select count(*) from public.ladoalado_login_links
      where email = v_email and created_at > now() - interval '1 hour') >= 5
    or (v_ip is not null and (select count(*) from public.ladoalado_login_links
      where ip_hash = v_ip and created_at > now() - interval '1 hour') >= 10)
    or (select count(*) from public.ladoalado_login_links) >= 300
  then
    return 'limit';
  end if;

  insert into public.ladoalado_login_links (email, ip_hash) values (v_email, v_ip);
  return 'send';
end;
$$;

-- The e-mail could not be sent after all: forget the row, so the person can
-- try again at once.
create or replace function public.ladoalado_login_cancel(p_email text)
returns void
language sql security definer set search_path = ''
as $$
  delete from public.ladoalado_login_links
  where id = (
    select id from public.ladoalado_login_links
    where email = lower(trim(coalesce(p_email, ''))) and created_at > now() - interval '1 minute'
    order by created_at desc
    limit 1
  );
$$;

revoke execute on function public.ladoalado_login_request(text, text) from public, anon, authenticated;
revoke execute on function public.ladoalado_login_cancel(text) from public, anon, authenticated;
grant execute on function public.ladoalado_login_request(text, text) to service_role;
grant execute on function public.ladoalado_login_cancel(text) to service_role;
