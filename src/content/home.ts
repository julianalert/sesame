import { area } from "./troyes";
import type { Faq } from "./services";
import { site } from "@/lib/site";

/** "35 €", with a non-breaking space. */
export const euros = (amount: number) =>
  `${amount.toLocaleString("fr-FR", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2, maximumFractionDigits: 2 })}\u00a0€`;

/** What is left to pay once the tax credit is deducted: "17,50 €" for 35 €. */
export const afterTaxCredit = (amount: number) => euros(amount * (1 - site.sap.taxCreditRate));

/**
 * The tax credit, said the same way everywhere. It applies to the services
 * the law lists and within yearly ceilings, so no sentence promises it
 * without that reserve.
 */
export const taxCredit = {
  short: "50 % de crédit d'impôt",
  note: `${site.name} est déclaré services à la personne : 50 % de crédit d'impôt sur les prestations éligibles, dans la limite des plafonds en vigueur.`,
};

function priceAnswer(): string {
  const { hourly, weekly } = site.prices;
  return [
    `La compagnie ponctuelle coûte ${euros(hourly)} de l'heure, soit ${afterTaxCredit(hourly)} après crédit d'impôt.`,
    `La compagnie hebdomadaire démarre à ${euros(weekly)} par mois, pour une rencontre d'une heure chaque semaine.`,
    "Les services d'aide à domicile font l'objet d'un devis gratuit.",
    "Les cafés, billets et autres dépenses pendant les rencontres restent à la charge de la personne accompagnée.",
  ].join(" ");
}

/** Closing call to action: what to expect from the person who comes. */
export const closing = {
  title: "Un accompagnant compétent, bienveillant et à l'écoute.",
  lead: "Sans engagement, vous arrêtez quand vous voulez.",
};

/** Questions answered on the home page: the general ones, then the local ones. */
export function generalFaq(): Faq[] {
  return [
    {
      q: "Quelle différence entre la compagnie et l'aide à domicile ?",
      a: "La compagnie, ponctuelle ou hebdomadaire, c'est du temps partagé : discuter, se promener, jouer, sortir. L'aide à domicile, c'est un coup de main pour le quotidien : ménage, courses, jardin, repas, transport. Les deux se combinent très bien.",
    },
    {
      q: "Qui est la personne qui vient me voir ?",
      a: "Une personne référente, choisie en fonction de ce que vous aimez faire et de vos horaires. Pour les visites de compagnie, vous retrouvez la même personne à chaque rencontre.",
    },
    {
      q: "À qui s'adressent vos services ?",
      a: "À tout le monde. Aux personnes âgées, aux personnes en situation de handicap ou à mobilité réduite, à ceux qui se remettent d'une opération, et aux familles ou aux actifs qui manquent de temps. Il n'y a ni condition d'âge, ni dossier à monter.",
    },
    area.faq[0],
    { q: "Combien ça coûte ?", a: priceAnswer() },
    {
      q: "Y a-t-il des frais en plus du prix affiché ?",
      a: "Non. Il n'y a ni frais de dossier, ni frais d'inscription : vous payez le temps passé avec vous, au prix annoncé, et l'aide à domicile fait toujours l'objet d'un devis avant de commencer. Seules vos dépenses personnelles pendant une sortie, comme un café ou un billet d'entrée, restent à votre charge.",
    },
    {
      q: "Ai-je droit au crédit d'impôt ?",
      a: `Oui, pour les prestations éligibles. ${site.name} est déclaré organisme de services à la personne : la moitié de ce que vous payez vous revient sous forme de crédit d'impôt, que vous soyez imposable ou non, dans la limite des plafonds en vigueur. Nous vous remettons chaque année l'attestation fiscale à joindre à votre déclaration.`,
    },
    {
      q: `${site.name} propose-t-il des soins ?`,
      a: "Non. Nous sommes un service à la personne non médical : de l'aide à domicile et de la compagnie. Nous n'assurons ni soins, ni toilette, ni aide au lever et au coucher, ni prise de médicaments. Pour ces besoins, nous vous orientons vers un service d'aide et de soins à domicile ou vers votre médecin.",
    },
    {
      q: "Que se passe-t-il si un rendez-vous doit changer ?",
      a: "Nous vous prévenons à l'avance, par téléphone, et nous vous proposons une autre date. Si la personne qui vient d'habitude est absente, nous ne vous envoyons quelqu'un d'autre qu'avec votre accord.",
    },
    {
      q: "Puis-je arrêter quand je veux ?",
      a: "Oui. Une visite ponctuelle ou un service d'aide à domicile ne vous engage à rien. La compagnie hebdomadaire se renouvelle chaque mois et s'arrête avant l'échéance suivante, sur simple demande.",
    },
    area.faq[3],
    area.faq[1],
    {
      q: "Comment se fait le paiement ?",
      a: "Par lien de paiement, envoyé une fois la prestation convenue. La personne qui règle pour un proche reçoit le lien directement.",
    },
  ];
}

/** What you pay and what comes back, in one line. */
const paidLine = (amount: number, per = "") =>
  `Vous réglez ${euros(amount)}${per}, la moitié vous revient en crédit d'impôt`;

/**
 * Price summary of an offer. `price` is there when the offer has a listed
 * price: it is shown struck through, next to what is left after the tax credit.
 */
export function offerPricing(slug: string): {
  price?: { amount: number; unit: string; prefix?: string };
  headline: string;
  lines: string[];
} {
  const { hourly, weekly } = site.prices;
  if (slug === "compagnie-hebdomadaire") {
    return {
      price: { amount: weekly, unit: "par mois", prefix: "À partir de" },
      headline: `À partir de ${euros(weekly)} par mois`,
      lines: [
        paidLine(weekly, " par mois"),
        "Une rencontre d'une heure chaque semaine",
        "Toujours la même personne",
        "Le jour et l'heure qui vous conviennent",
        "Renouvellement mensuel, sans engagement",
      ],
    };
  }
  if (slug === "compagnie-ponctuelle") {
    return {
      price: { amount: hourly, unit: "de l'heure" },
      headline: `${euros(hourly)} de l'heure`,
      lines: [
        paidLine(hourly, " de l'heure"),
        "Une visite d'une à trois heures",
        "L'activité qui vous fait envie",
        "Sans abonnement ni engagement",
      ],
    };
  }
  return {
    headline: "Sur devis, gratuit et sans engagement",
    lines: [
      "Un devis avant toute intervention",
      "Service ponctuel ou régulier",
      "Selon le service, la durée et la fréquence",
      "50 % de crédit d'impôt sur les prestations éligibles",
    ],
  };
}
