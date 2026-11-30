import { z } from "zod";
import type { OfferSlug } from "@/content/offers";

/**
 * Shapes shared by the quiz (browser) and the lead action (server). Nothing
 * here imports the content files, so their text stays out of the browser
 * bundle: services are checked on the server, in `actions/leads`.
 */
/** The questions of the contact form, in the order they are asked. */
export const quizSteps = ["who", "offer", "activities", "zone", "mobility", "rhythm", "time", "contact"] as const;
export type QuizStep = (typeof quizSteps)[number];

export const whoOptions = ["self", "family", "other"] as const;
export const offerOptions = [
  "compagnie-ponctuelle",
  "compagnie-hebdomadaire",
  "aide-a-domicile",
  "unsure",
] as const satisfies readonly (OfferSlug | "unsure")[];
export const mobilityOptions = ["independent", "slow", "home", "assisted"] as const;
export const rhythmOptions = ["once", "biweekly", "weekly", "twice_weekly", "three_plus", "unsure"] as const;
/** Answers from the first version of the quiz, still present on older leads. */
type LegacyRhythm = "discovery" | "two" | "four";
export const timeOptions = ["morning", "afternoon", "flexible"] as const;
export const methodOptions = ["phone", "whatsapp", "email"] as const;

/**
 * Where the person lives. `troyes` is the area Sésame serves; the two others
 * go to the waiting list, and tell us where the demand is.
 */
export const zoneOptions = ["troyes", "aube", "outside"] as const;
/** The only zone where requests are accepted today. */
export const servedZone = "troyes";

export type Who = (typeof whoOptions)[number];
export type OfferChoice = (typeof offerOptions)[number];
/** One of `zoneOptions`, or an answer from before the move to France. */
export type Zone = (typeof zoneOptions)[number] | "igreja" | "alvalade" | "lisboa";
export type Mobility = (typeof mobilityOptions)[number];
export type Rhythm = (typeof rhythmOptions)[number] | LegacyRhythm;
export type TimePref = (typeof timeOptions)[number];
export type ContactMethod = (typeof methodOptions)[number];
export type Fit = "qualified" | "waitlist" | "review";

const slug = z.string().regex(/^[a-z0-9-]{1,60}$/);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null)
    .nullable()
    .optional()
    .transform((v) => v ?? null);

export const leadSchema = z
  .object({
    who: z.enum(whoOptions),
    offer: z.enum(offerOptions),
    activities: z.array(slug).max(30),
    activityOther: optionalText(300),
    zone: z.enum(zoneOptions),
    mobility: z.enum(mobilityOptions),
    rhythm: z.enum(rhythmOptions),
    timePrefs: z.array(z.enum(timeOptions)).min(1).max(timeOptions.length),
    name: z.string().trim().min(2).max(120),
    phone: z
      .string()
      .trim()
      .max(40)
      .refine((v) => v.replace(/\D/g, "").length >= 9),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .max(200)
      .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)),
    method: z.enum(methodOptions),
    beneficiaryName: optionalText(120),
    beneficiaryAware: z.boolean().nullable(),
    message: optionalText(2000),
    consent: z.literal(true),
    source: optionalText(120),
    /** Honeypot: real visitors leave it empty. */
    website: z.string().max(200).optional(),
  })
  .refine((v) => v.activities.length > 0 || v.activityOther, { path: ["activities"] })
  .refine((v) => v.method !== "email" || v.email !== "", { path: ["email"] });

export type LeadInput = z.input<typeof leadSchema>;

/**
 * Qualification:
 *   needs daily assistance → the team reviews whether Sésame fits (no care)
 *   lives outside Troyes and its surroundings → waiting list
 *   otherwise → qualified
 */
export function computeFit(zone: Zone, mobility: Mobility): Fit {
  if (mobility === "assisted") return "review";
  if (zone !== servedZone) return "waitlist";
  return "qualified";
}
