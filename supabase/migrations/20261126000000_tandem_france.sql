-- Sésame, France. The service moves from Lisbon to Troyes and its
-- surroundings, and now has three offers: one-off companionship, weekly
-- companionship and a concierge service for seniors.
--
-- Object names keep the `ladoalado_` prefix: renaming tables, functions and
-- policies would break a running database for no visible benefit.
--
-- Safe to run more than once.

-- 1. Where the person lives is now "troyes" (Troyes and around), "aube" or
--    "outside". The site validates the value, so the database no longer
--    restricts it and the list can grow without a migration.
alter table public.ladoalado_leads
  drop constraint if exists ladoalado_leads_zone_check;

-- 2. Which offer the person asked for.
alter table public.ladoalado_leads
  add column if not exists offer text;

alter table public.ladoalado_leads
  drop constraint if exists ladoalado_leads_offer_check;

alter table public.ladoalado_leads
  add constraint ladoalado_leads_offer_check check (offer is null or offer in
    ('compagnie-ponctuelle', 'compagnie-hebdomadaire', 'conciergerie-senior', 'unsure'));

-- 3. "once": a single visit or a single service.
alter table public.ladoalado_leads
  drop constraint if exists ladoalado_leads_rhythm_check;

alter table public.ladoalado_leads
  add constraint ladoalado_leads_rhythm_check check (rhythm in
    ('once', 'biweekly', 'weekly', 'twice_weekly', 'three_plus', 'unsure', 'discovery', 'two', 'four'));

-- 4. The site is in French only.
alter table public.ladoalado_leads alter column locale set default 'fr';
alter table public.ladoalado_clients alter column locale set default 'fr';
