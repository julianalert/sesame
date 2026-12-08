import type { Faq, ServiceCategory } from "./services";
import { aideADomicileVideo, type Video } from "./videos";

/**
 * The three offers. The two companionship formulas are presented together on
 * `/compagnie`; the home-help offer ("Aide à domicile", category `conciergerie`) has its own page. Their slugs are also the
 * values stored on leads, so they must not change.
 */
export const offerSlugs = ["compagnie-ponctuelle", "compagnie-hebdomadaire", "aide-a-domicile"] as const;
export type OfferSlug = (typeof offerSlugs)[number];

export type Offer = {
  slug: OfferSlug;
  /** Which services the offer is made of. */
  category: ServiceCategory;
  /** Short name: navigation, cards, quiz. */
  name: string;
  /** Page heading and title. */
  title: string;
  /** Line under the name on cards. */
  tagline: string;
  /** One or two sentences for cards. */
  short: string;
  /** Meta description. */
  description: string;
  intro: string[];
  /** "Pour qui, pour quand": situations the offer answers. */
  occasionsTitle: string;
  occasions: string[];
  highlights: { title: string; text: string }[];
  steps: { title: string; text: string }[];
  /** Heading above the list of services. */
  servicesTitle: string;
  servicesLead: string;
  image: { src: string; alt: string };
  faq: Faq[];
  /** A YouTube video shown under the hero, with its title and what is said in it. */
  video?: Video;
};

export const offers: Offer[] = [
  {
    slug: "compagnie-ponctuelle",
    category: "compagnie",
    image: {
      src: "/images/promenades-sorties.jpg",
      alt: "Un homme en fauteuil roulant montre quelque chose du doigt à la femme qui se promène avec lui dans une allée de parc, au bord de l'eau.",
    },
    name: "Compagnie ponctuelle",
    title: "Compagnie ponctuelle à Troyes",
    tagline: "Une visite, quand vous en avez envie",
    short:
      "Une visite, une promenade ou une sortie accompagnée, à la demande. Sans abonnement : vous réservez quand vous en avez besoin.",
    description:
      "Compagnie ponctuelle à Troyes : une visite, une promenade ou une sortie accompagnée, à la demande et sans abonnement. Pour une personne âgée, isolée ou convalescente.",
    intro: [
      "Il y a des jours où l'on aimerait simplement que quelqu'un passe. Un dimanche trop calme, une semaine où la famille est en vacances, une sortie que l'on n'ose pas faire seul. La compagnie ponctuelle est faite pour ces moments-là.",
      "Vous nous appelez, vous nous dites ce qui vous ferait plaisir, et une personne de confiance vient passer un moment avec vous : une heure, deux, trois, chez vous ou dehors. Rien ne vous engage pour la suite.",
    ],
    occasionsTitle: "Dans quelles situations",
    occasions: [
      "Vos proches partent en vacances et vous ne voulez pas rester seul",
      "Vous avez envie d'une sortie précise : une exposition, un concert, un marché",
      "Un rendez-vous vous inquiète et vous préférez être accompagné",
      "Vous souhaitez offrir un après-midi de compagnie à un parent",
      "Vous voulez essayer avant de choisir des visites régulières",
    ],
    highlights: [
      {
        title: "Sans abonnement",
        text: "Vous réservez une visite quand vous le souhaitez. Pas de formule mensuelle, pas d'engagement.",
      },
      {
        title: "L'activité que vous choisissez",
        text: "Discuter, se promener, jouer, sortir : c'est vous qui décidez du programme.",
      },
      {
        title: "Une personne que vous pouvez retrouver",
        text: "Si la rencontre vous a plu, demandez la même personne la fois suivante.",
      },
    ],
    steps: [
      {
        title: "Vous nous dites ce qui vous ferait plaisir",
        text: "Par le formulaire ou par téléphone : l'activité, le jour, le lieu.",
      },
      {
        title: "Nous vous présentons la bonne personne",
        text: "Quelqu'un qui partage vos centres d'intérêt et qui est disponible au moment voulu.",
      },
      {
        title: "La rencontre a lieu",
        text: "D'une à trois heures, chez vous ou dehors. Vous décidez ensuite s'il y aura une prochaine fois.",
      },
    ],
    servicesTitle: "Ce que l'on peut faire ensemble",
    servicesLead: "Quelques idées. Si la vôtre n'y figure pas, dites-la-nous.",
    faq: [
      {
        q: "Quelle différence entre la compagnie ponctuelle et la compagnie hebdomadaire ?",
        a: "La compagnie ponctuelle se réserve à la demande, sans abonnement. La compagnie hebdomadaire installe un rendez-vous régulier, avec la même personne, à un tarif mensuel.",
      },
      {
        q: "Combien de temps à l'avance faut-il réserver ?",
        a: "Quelques jours suffisent le plus souvent. Pour une date précise, une sortie ou un rendez-vous, prévenez-nous dès que possible.",
      },
      {
        q: "Puis-je passer ensuite à des visites régulières ?",
        a: "Oui, à tout moment. Vous gardez alors la personne que vous connaissez déjà.",
      },
    ],
  },
  {
    slug: "compagnie-hebdomadaire",
    category: "compagnie",
    image: {
      src: "/images/conversation-lecture.jpg",
      alt: "Une dame au foulard coloré raconte une histoire, la main levée, à une jeune femme qui rit, autour d'un café et du journal.",
    },
    name: "Compagnie hebdomadaire",
    title: "Compagnie hebdomadaire à Troyes",
    tagline: "La même personne, chaque semaine",
    short:
      "Un rendez-vous régulier avec la même personne, chaque semaine. Un visage familier que l'on attend.",
    description:
      "Compagnie hebdomadaire à Troyes : des visites régulières avec la même personne pour rompre l'isolement, à tout âge. Sans engagement.",
    intro: [
      "Ce qui rompt l'isolement, ce n'est pas une visite de temps en temps. C'est de savoir que jeudi, à dix heures, quelqu'un va sonner. Un rendez-vous que l'on attend, que l'on prépare, et dont on reparle ensuite.",
      "Avec la compagnie hebdomadaire, vous retrouvez la même personne à un rythme régulier : une heure chaque semaine, ou davantage si vous le souhaitez. Au fil des rencontres, la confiance s'installe et une vraie relation se construit.",
    ],
    occasionsTitle: "Pour qui",
    occasions: [
      "Vous vivez seul et les journées se ressemblent",
      "Vos enfants habitent loin et s'inquiètent de vous savoir isolé",
      "Vous sortez moins depuis quelque temps et vous aimeriez vous y remettre",
      "Vous venez de perdre votre conjoint ou de changer de logement",
      "Vous souhaitez offrir à un parent une présence régulière",
    ],
    highlights: [
      {
        title: "Toujours la même personne",
        text: "Choisie selon vos goûts et vos horaires. Nous vous la présentons avant de commencer.",
      },
      {
        title: "À votre rythme",
        text: "Une heure chaque semaine pour commencer. Plus souvent ou plus longtemps si vous en avez envie.",
      },
      {
        title: "Sans engagement",
        text: "La formule se renouvelle chaque mois. Vous pouvez la modifier ou l'arrêter avant l'échéance suivante.",
      },
    ],
    steps: [
      {
        title: "Vous prenez contact",
        text: "Par le formulaire ou par téléphone, pour nous dire ce que vous aimeriez refaire avec quelqu'un.",
      },
      {
        title: "Nous vous présentons votre accompagnant",
        text: "Une personne choisie pour vous, selon vos goûts et vos horaires.",
      },
      {
        title: "Vos rencontres, chaque semaine",
        text: "Si cela vous plaît, vous continuez avec elle, le jour et à l'heure qui vous conviennent.",
      },
    ],
    servicesTitle: "Ce que l'on fait ensemble",
    servicesLead: "Le programme change au gré de vos envies et de la saison.",
    faq: [
      {
        q: "Qui est la personne qui vient me voir ?",
        a: "Une personne référente, choisie en fonction de ce que vous aimez faire et de vos horaires. Nous vous la présentons avant de commencer, et c'est elle que vous retrouvez ensuite.",
      },
      {
        q: "Et si cette personne ne peut pas venir ?",
        a: "Nous vous prévenons et nous proposons une autre date, ou un remplaçant qui ne vient que si vous l'acceptez.",
      },
      {
        q: "Puis-je changer de rythme ou arrêter ?",
        a: "Oui. La formule se renouvelle chaque mois : vous pouvez la modifier, la suspendre ou l'arrêter avant la prochaine échéance.",
      },
      {
        q: "Puis-je offrir ces visites à mon père ou à ma mère ?",
        a: "Oui. Vous réglez la formule, et votre parent confirme lui-même son envie de continuer. C'est aussi lui qui décide de ce qui est partagé avec vous.",
      },
    ],
  },
  {
    slug: "aide-a-domicile",
    category: "conciergerie",
    video: aideADomicileVideo,
    image: {
      src: "/images/hero-aide-a-domicile.jpg",
      alt: "Une femme déballe un panier du marché sur la table de la cuisine et rit avec un homme en fauteuil roulant qui range les courses avec elle.",
    },
    name: "Aide à domicile",
    title: "Aide à domicile à Troyes : ménage, courses, repas, jardin",
    tagline: "Un seul interlocuteur pour le quotidien",
    short:
      "Ménage, courses, jardin, repas, transport : vous nous dites ce dont vous avez besoin, nous nous occupons d'organiser le reste.",
    description:
      "Aide à domicile à Troyes : ménage, repassage, courses, repas, jardin, transport. Pour tous, à tout âge, avec un seul interlocuteur. 50 % de crédit d'impôt, devis gratuit.",
    intro: [
      "Bien vivre chez soi tient souvent à peu de chose : des vitres propres, un frigo plein, une haie taillée, quelqu'un pour vous conduire chez le coiffeur. Séparément, chacune de ces tâches est simple. Les organiser toutes, quand le temps manque, que l'on avance en âge, que l'on se déplace en fauteuil ou que l'on sort d'une opération, devient un casse-tête.",
      "L'aide à domicile Sésame fonctionne comme une conciergerie : un seul interlocuteur. Vous nous dites ce dont vous avez besoin, une fois ou régulièrement, et nous nous occupons d'organiser l'intervention et d'en assurer le suivi. Vous savez toujours qui vient, quel jour et pour quoi faire.",
    ],
    occasionsTitle: "Dans quelles situations",
    occasions: [
      "Le ménage, le linge ou le jardin vous prennent trop de temps ou d'énergie",
      "Vous vous déplacez en fauteuil et certaines tâches sont hors de portée",
      "Vous sortez d'une hospitalisation et il faut tenir la maison quelques semaines",
      "Vous ne conduisez pas, ou plus, et chaque déplacement se complique",
      "Vous aidez un proche chaque jour et vous avez besoin de souffler",
      "Vous habitez loin et vous voulez organiser le quotidien d'un proche",
    ],
    highlights: [
      {
        title: "Un seul numéro",
        text: "Une demande, quelle qu'elle soit, et nous nous chargeons de l'organisation.",
      },
      {
        title: "À la carte",
        text: "Un service ponctuel ou des passages réguliers. Vous ajoutez ou retirez ce que vous voulez.",
      },
      {
        title: "Un devis avant toute intervention",
        text: "Gratuit et sans engagement. Vous savez ce qui sera fait et combien cela coûte avant de décider.",
      },
    ],
    steps: [
      {
        title: "Vous nous décrivez votre besoin",
        text: "Par le formulaire ou par téléphone : le service, l'adresse, la fréquence souhaitée.",
      },
      {
        title: "Nous vous envoyons un devis",
        text: "Clair et détaillé, sans engagement. Nous répondons à vos questions.",
      },
      {
        title: "Nous organisons l'intervention",
        text: "Au jour convenu, puis nous prenons de vos nouvelles pour vérifier que tout s'est bien passé.",
      },
    ],
    servicesTitle: "Nos services d'aide à domicile",
    servicesLead: "Chaque service peut être demandé seul, ponctuellement ou de façon régulière.",
    faq: [
      {
        q: "À qui s'adresse l'aide à domicile Sésame ?",
        a: "À tout le monde, sans condition d'âge : personnes âgées, personnes en situation de handicap ou à mobilité réduite, personnes qui se remettent d'une opération, familles et actifs qui manquent de temps.",
      },
      {
        q: "L'aide à domicile ouvre-t-elle droit au crédit d'impôt ?",
        a: "Oui, pour les prestations éligibles, comme le ménage, le repassage, le petit jardinage ou la préparation des repas. Sésame est déclaré services à la personne : la moitié de ce que vous payez vous revient en crédit d'impôt, dans la limite des plafonds en vigueur. Le devis précise ce qui est éligible.",
      },
      {
        q: "L'aide à domicile Sésame comprend-elle des soins ou une aide à la toilette ?",
        a: "Non. C'est une aide à domicile non médicale : nous n'assurons ni toilette, ni aide au lever et au coucher, ni prise de médicaments. Pour ces besoins, nous vous orientons vers un service d'aide et de soins à domicile ou vers votre médecin.",
      },
      {
        q: "Puis-je demander un seul service, une seule fois ?",
        a: "Oui. Des vitres à laver avant l'hiver, un trajet pour un rendez-vous, une haie à tailler : il n'y a pas de minimum ni d'abonnement.",
      },
      {
        q: "Puis-je organiser ces services pour un proche, à distance ?",
        a: "Oui. Vous faites la demande et vous réglez, votre proche donne son accord. Nous vous tenons informé de ce qui a été fait, avec son consentement.",
      },
      {
        q: "Peut-on associer aide à domicile et visites de compagnie ?",
        a: "Oui, et c'est fréquent : une visite chaque semaine, le ménage deux fois par mois et un trajet de temps en temps, par exemple.",
      },
    ],
  },
];

const bySlug = new Map<string, Offer>(offers.map((o) => [o.slug, o]));

/** Anchor of a companionship formula on `/compagnie`. */
export const formulaAnchor = (offer: Offer) => offer.slug.replace("compagnie-", "");

/** Where an offer is presented. */
export const offerPath = (offer: Offer) =>
  offer.category === "conciergerie" ? `/${offer.slug}` : `/compagnie#${formulaAnchor(offer)}`;

/** Slugs stored on leads before an offer was renamed. Kept so the CRM can still name them. */
const legacySlugs: Record<string, OfferSlug> = { "conciergerie-senior": "aide-a-domicile" };

export function getOffer(slug: string): Offer | undefined {
  return bySlug.get(legacySlugs[slug] ?? slug);
}
