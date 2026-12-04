import { offers } from "@/content/offers";
import { services } from "@/content/services";
import { dict } from "@/i18n/get-dictionary";
import { frequencyKeys } from "@/lib/site";
import type { EncounterStatus, LeadStatus, Mood, Plan, PlanStatus } from "@/lib/types";
import type { Fit } from "@/lib/quiz";

/**
 * Names and colours of the stored values, as the admin space shows them.
 * Server side only (it reads the site's content): client components receive
 * the lists they need as props.
 */
export type Option = { value: string; label: string; color?: string };

const options = <T extends string>(map: Record<T, { label: string; color: string }>): Option[] =>
  (Object.keys(map) as T[]).map((value) => ({ value, ...map[value] }));

export const leadStatus: Record<LeadStatus, { label: string; color: string }> = {
  new: { label: "Nouvelle", color: "var(--c8)" },
  contacted: { label: "Contactée", color: "var(--c4)" },
  discovery_booked: { label: "Rendez-vous planifié", color: "var(--c1)" },
  discovery_done: { label: "Rendez-vous fait", color: "var(--c7)" },
  subscribed: { label: "Devenue cliente", color: "var(--c3)" },
  waitlist: { label: "Liste d'attente", color: "var(--c6)" },
  lost: { label: "Perdue", color: "var(--fg3)" },
};
export const leadStatusOptions = options(leadStatus);

export const fit: Record<Fit, { label: string; color: string }> = {
  qualified: { label: "Dans la zone", color: "var(--c3)" },
  waitlist: { label: "Hors zone", color: "var(--fg3)" },
  review: { label: "À évaluer", color: "var(--c4)" },
};

export const plan: Record<Plan, { label: string; color: string }> = {
  none: { label: "Sans formule", color: "var(--fg3)" },
  discovery: { label: "Premier rendez-vous", color: "var(--c4)" },
  subscription: { label: "Régulier", color: "var(--c1)" },
};
export const planOptions = options(plan);

export const planStatus: Record<PlanStatus, { label: string; color: string }> = {
  active: { label: "Actif", color: "var(--c3)" },
  paused: { label: "En pause", color: "var(--c4)" },
  cancelled: { label: "Arrêté", color: "var(--fg3)" },
};
export const planStatusOptions = options(planStatus);

export const encounterStatus: Record<EncounterStatus, { label: string; color: string }> = {
  scheduled: { label: "Prévue", color: "var(--c1)" },
  completed: { label: "Réalisée", color: "var(--c3)" },
  cancelled_client: { label: "Annulée par le client", color: "var(--c8)" },
  cancelled_team: { label: "Annulée par l'équipe", color: "var(--c2)" },
};
export const encounterStatusOptions = options(encounterStatus);

/** How the visit went, in the helper's words. */
export const mood: Record<Mood, { label: string; color: string }> = {
  very_good: { label: "Très bonne visite", color: "var(--c3)" },
  good: { label: "Bonne visite", color: "var(--c1)" },
  tired: { label: "Personne fatiguée", color: "var(--c4)" },
  low: { label: "Moral en baisse", color: "var(--c2)" },
};
export const moodOptions = options(mood);

const offerColors = ["var(--c5)", "var(--c7)", "var(--c1)"];
export const offerOptions: Option[] = offers.map((offer, i) => ({ value: offer.slug, label: offer.name, color: offerColors[i % 3] }));
export const offerOf = (slug: string | null) => offerOptions.find((o) => o.value === slug);

export const frequencyOptions: Option[] = frequencyKeys.map((key) => ({ value: key, label: dict.quiz.rhythm.options[key] }));

/** The services a report can tick, grouped as on the site. */
export const serviceOptions: Array<{ slug: string; name: string }> = services.map((s) => ({ slug: s.slug, name: s.name }));
const serviceNames = new Map(serviceOptions.map((s) => [s.slug, s.name]));
export const serviceLabel = (slug: string) => serviceNames.get(slug) ?? slug;

export const requestKind = dict.account.request.kinds;
