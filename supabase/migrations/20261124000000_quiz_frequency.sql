-- Lado a Lado: new frequency answers in the quiz
--
-- The quiz now offers: every two weeks, once a week, twice a week, three times
-- a week or more. The old answers stay allowed so earlier leads are untouched.
--
-- Safe to run more than once.

alter table public.ladoalado_leads
  drop constraint if exists ladoalado_leads_rhythm_check;

alter table public.ladoalado_leads
  add constraint ladoalado_leads_rhythm_check check (rhythm in
    ('biweekly', 'weekly', 'twice_weekly', 'three_plus', 'unsure', 'discovery', 'two', 'four'));
