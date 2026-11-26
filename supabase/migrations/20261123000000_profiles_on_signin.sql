-- Lado a Lado: create profiles on sign-in, not on sign-up
--
-- For databases set up with the first version of the initial migration, which
-- (1) added a trigger on auth.users and (2) copied every existing account of
-- the Supabase project into ladoalado_profiles. In a project shared with other
-- apps that filled the table with people who never used Lado a Lado.
--
-- Safe to run more than once, and a no-op on a database created from the
-- current initial migration.

-- 1. Stop adding a profile for every new account of the project.
drop trigger if exists ladoalado_on_auth_user_created on auth.users;
drop function if exists public.ladoalado_handle_new_user();

-- 2. Profiles are created by the app instead, the first time a signed-in
--    person reaches Lado a Lado.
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

revoke execute on function public.ladoalado_ensure_profile() from public, anon;
grant execute on function public.ladoalado_ensure_profile() to authenticated;

-- 3. Remove the copied profiles. Kept: staff, anyone attached to a client
--    record, and anyone who wrote a request or a note. A removed person who
--    later signs in to Lado a Lado simply gets a fresh profile.
--
--    To preview what will be removed, run this SELECT first:
--
--    select p.email from public.ladoalado_profiles p
--    where p.role <> 'staff'
--      and not exists (select 1 from public.ladoalado_clients c
--                      where c.user_id = p.id or c.payer_user_id = p.id)
--      and not exists (select 1 from public.ladoalado_requests r where r.created_by = p.id)
--      and not exists (select 1 from public.ladoalado_notes n where n.author_id = p.id);

delete from public.ladoalado_profiles p
where p.role <> 'staff'
  and not exists (select 1 from public.ladoalado_clients c
                  where c.user_id = p.id or c.payer_user_id = p.id)
  and not exists (select 1 from public.ladoalado_requests r where r.created_by = p.id)
  and not exists (select 1 from public.ladoalado_notes n where n.author_id = p.id);
