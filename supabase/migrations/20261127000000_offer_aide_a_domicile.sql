-- The concierge offer is now called "Aide à domicile", the words people
-- search for, and lives at /aide-a-domicile. Its key on leads follows.
--
-- Safe to run more than once.

alter table public.ladoalado_leads
  drop constraint if exists ladoalado_leads_offer_check;

update public.ladoalado_leads
  set offer = 'aide-a-domicile'
  where offer = 'conciergerie-senior';

alter table public.ladoalado_leads
  add constraint ladoalado_leads_offer_check check (offer is null or offer in
    ('compagnie-ponctuelle', 'compagnie-hebdomadaire', 'aide-a-domicile', 'unsure'));
