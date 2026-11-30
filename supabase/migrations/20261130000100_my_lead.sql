-- Someone who signs in before becoming a client has no formula to show. This
-- tells the client space whether that person already sent a request with the
-- e-mail they signed in with, so the page can say "we have your request"
-- instead of "we found nothing".
--
-- Returns the date of their latest request and whether it is on the waiting
-- list, nothing else. Null when no request carries this e-mail. The e-mail
-- comes from the profile, which is only ever filled from a confirmed address.
--
-- Safe to run more than once.

create or replace function public.ladoalado_my_lead()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('created_at', l.created_at, 'waitlist', l.status = 'waitlist')
  from public.ladoalado_leads l
  join public.ladoalado_profiles p on p.id = (select auth.uid())
  where l.email is not null and lower(l.email) = p.email
  order by l.created_at desc
  limit 1;
$$;

revoke execute on function public.ladoalado_my_lead() from public, anon;
grant execute on function public.ladoalado_my_lead() to authenticated;
