import { routes } from "@/lib/site";

/** Query parameters the quiz reads to skip what the visitor already told us. */
export type StartParams = {
  /** Offer slug, e.g. "aide-a-domicile". */
  offre?: string;
  /** Service slug, e.g. "jardinage". */
  service?: string;
  who?: "self" | "family" | "other";
  rhythm?: "biweekly" | "weekly";
};

/** Link to the quiz, pre-filled. */
export function startHref(params: StartParams = {}): string {
  const query = new URLSearchParams(
    Object.entries(params).filter((entry): entry is [string, string] => !!entry[1]),
  ).toString();
  return query ? `${routes.start}?${query}` : routes.start;
}
