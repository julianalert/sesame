import { getOffer } from "@/content/offers";
import { dict } from "@/i18n/get-dictionary";
import type { OfferChoice, Zone } from "@/lib/quiz";

/** Names shown in the CRM for the values stored on a lead. */
export function zoneLabel(zone: Zone): string {
  const labels: Record<string, string> = dict.quiz.zone.options;
  return labels[zone] ?? zone;
}

export function offerLabel(offer: OfferChoice | null): string {
  if (!offer) return dict.admin.common.none;
  return getOffer(offer)?.name ?? dict.quiz.offer.options[offer].title;
}
