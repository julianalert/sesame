/**
 * Business facts in one place. Contact and legal details come from the
 * environment so nothing is invented: when a value is empty, the UI hides it.
 */
const env = (value: string | undefined) => (value ?? "").trim();

const fallbackUrl = process.env.NODE_ENV === "production" ? "https://allosesame.com" : "http://localhost:3000";

export const site = {
  name: "Sésame",
  domain: "allosesame.com",
  url: (env(process.env.NEXT_PUBLIC_SITE_URL) || fallbackUrl).replace(/\/$/, ""),
  slogan: "Créateurs de liens",
  /** One-line description reused in metadata and structured data. */
  tagline: "Services à la personne",
  country: "FR",
  phone: env(process.env.NEXT_PUBLIC_CONTACT_PHONE),
  whatsapp: env(process.env.NEXT_PUBLIC_CONTACT_WHATSAPP),
  email: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  /** Postal address of the company. Shown and sent to search engines only when filled in. */
  address: {
    street: env(process.env.NEXT_PUBLIC_ADDRESS_STREET),
    postalCode: env(process.env.NEXT_PUBLIC_ADDRESS_POSTAL_CODE),
    city: env(process.env.NEXT_PUBLIC_ADDRESS_CITY),
  },
  /** Mentions légales. Empty values show "à compléter" on the legal page only. */
  legal: {
    company: env(process.env.NEXT_PUBLIC_LEGAL_COMPANY),
    siret: env(process.env.NEXT_PUBLIC_LEGAL_SIRET),
    director: env(process.env.NEXT_PUBLIC_LEGAL_DIRECTOR),
    host: "Vercel Inc., 440 N Barranca Avenue #4133, Covina, CA 91723, États-Unis",
  },
  /**
   * Prices in euros, VAT included.
   *   hourly: one-off companionship, per hour.
   *   weekly: weekly companionship, per month, for one hour every week.
   * Concierge services are quoted case by case and have no listed price.
   */
  prices: { hourly: 35, weekly: 129 },
  /**
   * Sésame is a declared "services à la personne" business: clients get half
   * of what they pay back as a tax credit, for the services the law lists.
   * The declaration number is shown in the legal notice when it is filled in.
   */
  sap: { number: env(process.env.NEXT_PUBLIC_SAP_NUMBER), taxCreditRate: 0.5 },
  /** Length of a standard meeting. */
  encounterMinutes: 60,
  maxEncounterMinutes: 180,
  timeZone: "Europe/Paris",
};

/** Rhythms a client can agree on. Same keys as the quiz answers. */
export const frequencyKeys = ["biweekly", "weekly", "twice_weekly", "three_plus"] as const;
export type FrequencyKey = (typeof frequencyKeys)[number];

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function whatsappHref(phone: string) {
  return `https://wa.me/${phone.replace(/\D/g, "")}`;
}

/** Public URLs of the fixed pages. City and service pages are built in `content/`. */
export const routes = {
  home: "/",
  /** The contact form: a few questions, then the contact details. */
  start: "/contact",
  login: "/connexion",
  account: "/compte",
  /** Sent on to the admin space, which has its own address (see `src/proxy.ts`). */
  admin: "/admin",
  privacy: "/confidentialite",
  legal: "/mentions-legales",
} as const;

/** Absolute URL for a site path. */
export function absoluteUrl(path = "/") {
  return `${site.url}${path === "/" ? "" : path}`;
}
