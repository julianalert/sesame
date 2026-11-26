import type { Faq, ServiceSlug } from "./services";

/**
 * Who Sésame works for. The services are open to everyone, so the service
 * pages name no public. Two publics have a page of their own, because people
 * search for them by name: "aide à domicile personnes âgées" and "aide à
 * domicile personne handicapée". The others are named on the home page.
 *
 * Sésame does not provide care, whoever it works for: no page here may
 * describe washing, dressing, transfers, medication or any other care act.
 */
export type AudienceSlug = "personnes-agees" | "handicap";

export type Audience = {
  slug: AudienceSlug;
  path: string;
  /** Short name: breadcrumb, cards, footer. */
  name: string;
  /** Page heading and title: the words people search, and Troyes. */
  title: string;
  /** Meta description. */
  description: string;
  /** For structured data. */
  serviceType: string;
  audienceType: string;
  lead: string;
  introTitle: string;
  intro: string[];
  situationsTitle: string;
  situations: string[];
  servicesTitle: string;
  servicesLead: string;
  /** The services this public asks for most, in the order shown. */
  services: ServiceSlug[];
  /** What Sésame does not do, and who does. */
  limits: string;
  faq: Faq[];
  image: { src: string; alt: string };
};

export const audiences: Audience[] = [
  {
    slug: "personnes-agees",
    path: "/aide-a-domicile-personnes-agees",
    name: "Personnes âgées",
    title: "Aide à domicile pour personnes âgées à Troyes",
    description:
      "Aide à domicile pour personnes âgées à Troyes : ménage, courses, repas, jardin, transport accompagné et visites de compagnie. Toujours la même personne. 50 % de crédit d'impôt.",
    serviceType: "Aide à domicile pour personnes âgées",
    audienceType: "Personnes âgées et leurs proches",
    lead: "Rester chez soi, dans sa maison et ses habitudes, avec quelqu'un de confiance pour ce qui devient fatigant.",
    introTitle: "Bien vieillir chez soi, à Troyes",
    intro: [
      "Avec l'âge, ce ne sont pas les grandes choses qui lâchent en premier, mais les petites : porter les packs d'eau, changer les draps, tondre, conduire quand il fait nuit. Chacune se règle facilement, à condition d'avoir quelqu'un sur qui compter.",
      "Sésame vient à domicile, à Troyes et dans les communes voisines, pour l'entretien de la maison, les courses, les repas, le jardin et les déplacements. Et pour le reste aussi : une visite, une promenade, une partie de cartes. Vous retrouvez la même personne à chaque passage, et un seul interlocuteur organise tout.",
      "Vous habitez loin de vos parents ? Vous faites la demande, ils donnent leur accord, et nous vous tenons au courant de ce qui a été fait.",
    ],
    situationsTitle: "Dans quelles situations",
    situations: [
      "Le ménage, le linge ou le jardin deviennent trop fatigants",
      "Vous ne conduisez plus et chaque sortie se complique",
      "Vous vivez seul et les journées sont longues",
      "Vous rentrez chez vous après une hospitalisation",
      "Vous organisez à distance le quotidien d'un parent",
      "Vous aidez votre conjoint chaque jour et vous avez besoin de souffler",
    ],
    servicesTitle: "Les services les plus demandés par les personnes âgées",
    servicesLead: "Chaque service se demande seul, une fois ou régulièrement. Vous pouvez en ajouter ou en retirer à tout moment.",
    services: [
      "aide-menagere-repassage",
      "aide-aux-courses",
      "preparation-repas",
      "portage-repas",
      "jardinage",
      "transport-accompagne",
      "garde-de-nuit",
      "conversation-lecture",
    ],
    limits:
      "Sésame est une aide à domicile non médicale. Nous n'assurons ni soins, ni toilette, ni aide au lever et au coucher, ni prise de médicaments. Pour ces besoins, votre médecin ou un service autonomie à domicile vous orientera, et nous intervenons volontiers en complément.",
    faq: [
      {
        q: "Faut-il toucher l'APA pour faire appel à vous ?",
        a: "Non. Vous faites appel à Sésame sans condition d'âge ni de dépendance, et sans dossier à monter.",
      },
      {
        q: "Est-ce toujours la même personne qui vient ?",
        a: "Oui. C'est ce qui permet de prendre ses habitudes et de faire confiance. Si elle est absente, nous vous prévenons et nous vous proposons une autre date ou un remplaçant que vous acceptez.",
      },
      {
        q: "Mon père ne veut pas entendre parler d'aide. Comment faire ?",
        a: "Commencez par un service qui ne ressemble pas à de l'aide : le jardin, les vitres, un trajet. La confiance vient avec la personne, et le reste suit souvent de lui-même.",
      },
      {
        q: "Puis-je organiser l'aide à domicile de mes parents sans habiter Troyes ?",
        a: "Oui. Vous faites la demande et vous réglez, vos parents donnent leur accord. Nous vous tenons informé de ce qui a été fait, avec leur consentement.",
      },
    ],
    image: {
      src: "/images/personnes-agees.jpg",
      alt: "Une dame âgée et une femme écossent des petits pois en riant, à la table d'une terrasse ensoleillée.",
    },
  },
  {
    slug: "handicap",
    path: "/aide-a-domicile-handicap",
    name: "Handicap et mobilité réduite",
    title: "Aide à domicile pour personnes handicapées à Troyes",
    description:
      "Aide à domicile à Troyes pour personnes en situation de handicap ou à mobilité réduite : ménage, courses, repas, transport accompagné, sorties. Sans soins. 50 % de crédit d'impôt.",
    serviceType: "Aide à domicile pour personnes en situation de handicap",
    audienceType: "Personnes en situation de handicap ou à mobilité réduite, et leurs proches",
    lead: "Un coup de main pour ce que le logement, le fauteuil ou la fatigue rendent compliqué. Vous décidez de tout, nous faisons avec vous.",
    introTitle: "Garder ses forces pour ce qui compte",
    intro: [
      "Quand on se déplace en fauteuil, avec une canne, ou que l'on vit avec une maladie qui fatigue, certaines tâches prennent une énergie folle : les vitres, les placards du haut, les courses lourdes, le jardin. Les confier, c'est garder ses forces pour le reste.",
      "Sésame intervient à domicile, à Troyes et dans les communes voisines, quel que soit votre âge. Vous nous dites ce que vous faites vous-même et ce que vous préférez confier. La personne qui vient s'adapte à votre logement, à votre matériel et à votre façon de faire, et c'est la même à chaque passage.",
      "Nous accompagnons aussi les sorties : un rendez-vous, des courses en ville, un musée, une promenade au parc des Moulins.",
    ],
    situationsTitle: "Dans quelles situations",
    situations: [
      "Vous vous déplacez en fauteuil roulant ou avec une aide à la marche",
      "Une maladie chronique vous fatigue, certains jours plus que d'autres",
      "Vous vous remettez d'un accident ou d'une opération",
      "Vous voulez sortir davantage, sans dépendre de vos proches",
      "Vous êtes parent ou conjoint aidant et vous avez besoin d'un relais",
    ],
    servicesTitle: "Les services les plus demandés",
    servicesLead: "Chaque service se demande seul, une fois ou régulièrement, et s'adapte à ce que vous faites déjà vous-même.",
    services: [
      "aide-menagere-repassage",
      "aide-aux-courses",
      "preparation-repas",
      "nettoyage-vitres",
      "jardinage",
      "transport-accompagne",
      "accompagnement-rendez-vous",
      "promenades-sorties",
    ],
    limits:
      "Sésame n'assure ni soins, ni aide à la toilette, ni transferts, ni aide au lever et au coucher. Pour l'aide aux actes essentiels, la MDPH de l'Aube et les services autonomie à domicile sont les bons interlocuteurs. Nous intervenons volontiers en complément.",
    faq: [
      {
        q: "Intervenez-vous quel que soit le handicap ?",
        a: "Oui, pour l'entretien du logement, les courses, les repas, les trajets et les sorties, tant qu'aucun soin ni geste technique n'est nécessaire. Parlons-en : nous vous dirons franchement ce que nous pouvons faire.",
      },
      {
        q: "Faut-il une reconnaissance de la MDPH ?",
        a: "Non. Aucune démarche ni justificatif : vous faites appel à nous comme n'importe quel particulier.",
      },
      {
        q: "Pouvez-vous transporter un fauteuil roulant ?",
        a: "Un fauteuil pliant, oui : précisez-le en réservant pour que le véhicule soit adapté. Pour un fauteuil électrique ou un trajet sans transfert, il faut un véhicule aménagé, et un service de transport spécialisé sera mieux placé que nous.",
      },
      {
        q: "Est-ce toujours la même personne qui vient ?",
        a: "Oui. Elle connaît votre logement, votre matériel et vos habitudes, et vous n'avez pas à tout réexpliquer à chaque fois.",
      },
    ],
    image: {
      src: "/images/handicap.jpg",
      alt: "Une femme en fauteuil roulant arrose ses plantes en riant avec la femme qui vient l'aider, dans un salon lumineux.",
    },
  },
];

const bySlug = new Map<string, Audience>(audiences.map((a) => [a.slug, a]));

export function getAudience(slug: AudienceSlug): Audience {
  return bySlug.get(slug)!;
}

/**
 * Everyone Sésame works for, for the "for whom" cards of the home page and of
 * the home-help page. The first two lead to their own page.
 */
export const publics: { key: string; title: string; text: string; href?: string }[] = [
  {
    key: "personnes-agees",
    title: "Personnes âgées",
    text: "Rester chez soi, avec de l'aide pour la maison, les courses et les trajets, et de la compagnie.",
    href: "/aide-a-domicile-personnes-agees",
  },
  {
    key: "handicap",
    title: "Handicap et mobilité réduite",
    text: "Confier ce que le logement ou la fatigue rendent compliqué, et sortir plus facilement.",
    href: "/aide-a-domicile-handicap",
  },
  {
    key: "convalescence",
    title: "Après une hospitalisation",
    text: "Quelques semaines d'aide, le temps de se remettre d'une opération ou d'un accident.",
  },
  {
    key: "actifs",
    title: "Quand le temps manque",
    text: "Ménage, repassage, jardin : pour les familles et les actifs qui préfèrent passer leur week-end autrement.",
  },
];
