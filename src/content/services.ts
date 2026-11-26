/**
 * Everything Sésame does, one entry per service. Each entry becomes a page
 * (`/aide-a-domicile/jardinage`, `/compagnie/promenades-sorties`), a card
 * on the offer pages and an option in the quiz. The paragraph that names
 * places in Troyes lives in `content/troyes.ts`.
 *
 * The services are for everyone: older people, people with a disability,
 * people recovering from an operation, busy households. No text may suggest
 * that only older people are welcome.
 *
 * Sésame does not provide care. Nothing here may describe washing, dressing,
 * getting up or going to bed, medication or any other care act.
 */
export type Faq = { q: string; a: string };

/**
 * `compagnie` = the two companionship offers; `conciergerie` = help with daily
 * life, sold as "Aide à domicile" (the words people search) at `/aide-a-domicile`.
 */
export type ServiceCategory = "compagnie" | "conciergerie";

export const serviceSlugs = [
  "conversation-lecture",
  "promenades-sorties",
  "aide-informatique-administrative",
  "jeux-de-societe",
  "sorties-culturelles",
  "accompagnement-rendez-vous",
  "aide-aux-courses",
  "preparation-repas",
  "garde-de-nuit",
  "aide-menagere-repassage",
  "nettoyage-vitres",
  "jardinage",
  "portage-repas",
  "transport-accompagne",
  "repit-aidants",
] as const;
export type ServiceSlug = (typeof serviceSlugs)[number];

export type Service = {
  slug: ServiceSlug;
  /** Short name: cards, quiz, footer. */
  name: string;
  /**
   * Page heading and title: the words people search (see `docs/seo/`) and where
   * (Troyes). It names no public: the services are open to everyone, and the
   * `seniors` sentence below carries the searches made for an older person.
   */
  title: string;
  categories: ServiceCategory[];
  /** One or two sentences for cards. */
  short: string;
  /** Meta description. */
  description: string;
  /** What the service changes for an older person: one sentence, shown in its own block on the page. */
  seniors: string;
  intro: string[];
  /** Heading of the list below, then the list. */
  includesTitle: string;
  includes: string[];
  /** What the service is not, when it could be mistaken for care. */
  limits?: string;
  /**
   * Home-help services only. In which situations the service fits, whatever
   * the person's age, and what Sésame does not take on: end-of-works cleaning,
   * landscaping, taxi rides.
   */
  fits?: string[];
  notFor?: string;
  faq: Faq[];
  image: { src: string; alt: string };
  /** Arranged case by case rather than booked like a visit. */
  onRequest?: boolean;
};

export const services: Service[] = [
  {
    slug: "conversation-lecture",
    name: "Conversation, lecture et écriture",
    title: "Visites de compagnie à domicile à Troyes",
    categories: ["compagnie"],
    short: "Prendre des nouvelles, lire le journal à voix haute ou écrire cette lettre restée en attente.",
    description:
      "Visites de compagnie à domicile à Troyes : quelqu'un de confiance vient discuter, lire le journal ou écrire une lettre. Pour une personne âgée, isolée ou convalescente.",
    seniors:
      "Pour une personne âgée qui vit seule, une visite régulière change la semaine : un rendez-vous à attendre, et quelqu'un à qui raconter.",
    intro: [
      "Certaines journées sont longues quand personne ne passe, et la solitude s'installe sans bruit. Une visite de convivialité, c'est quelqu'un qui sonne à l'heure dite, qui s'assoit et qui a le temps : pour parler de tout, commenter les nouvelles, feuilleter un album ou relire une lettre.",
      "Vous retrouvez la même personne à chaque visite. Au fil des rencontres, elle connaît vos habitudes, vos sujets préférés et le prénom de vos petits-enfants. C'est ce qui fait la différence entre une présence et une vraie compagnie.",
    ],
    includesTitle: "Ce que nous faisons ensemble",
    includes: [
      "Discuter autour d'un café, chez vous ou en terrasse",
      "Lire à voix haute le journal, un roman ou le courrier",
      "Écrire une lettre, une carte de vœux ou vos souvenirs",
      "Trier des photos et raconter ce qu'il y a derrière",
      "Passer un appel ou un appel vidéo à la famille",
    ],
    faq: [
      {
        q: "Combien de temps dure une visite ?",
        a: "D'une à trois heures. Vous choisissez la durée qui vous convient, et elle peut changer d'une fois sur l'autre.",
      },
      {
        q: "Et si le courant ne passe pas ?",
        a: "Dites-le-nous simplement. Nous vous présentons quelqu'un d'autre, sans que vous ayez à vous justifier.",
      },
    ],
    image: {
      src: "/images/conversation-lecture.jpg",
      alt: "Une dame au foulard coloré raconte une histoire, la main levée, à une jeune femme qui rit, autour d'un café et du journal.",
    },
  },
  {
    slug: "promenades-sorties",
    name: "Promenades et sorties",
    title: "Promenades et sorties accompagnées à Troyes",
    categories: ["compagnie"],
    short: "Un tour dans le quartier, le parc, le café habituel. À votre pas, sans se presser.",
    description:
      "Promenades et sorties accompagnées à Troyes : parc, marché, café du quartier, à votre rythme. Pour les personnes âgées ou à mobilité réduite. Sans engagement.",
    seniors:
      "Avec une personne âgée, nous marchons à son pas, avec la canne ou le déambulateur, et nous connaissons les bancs du trajet.",
    intro: [
      "On sort moins quand on n'a personne avec qui sortir. Avoir quelqu'un à son bras, ou simplement à côté de soi, suffit souvent à retrouver le chemin du parc, du marché ou du café où l'on avait ses habitudes.",
      "La personne qui vous accompagne marche à votre pas, connaît les bancs sur le trajet et ne regarde pas sa montre. Elle vient vous chercher à votre porte et vous y raccompagne.",
    ],
    includesTitle: "Ce que nous faisons ensemble",
    includes: [
      "Une promenade dans le quartier ou au parc, avec des pauses",
      "Un café ou un déjeuner en terrasse",
      "Un tour au marché ou dans les commerces",
      "Une visite au cimetière ou à un proche",
      "Une sortie avec canne ou déambulateur, sans se presser",
    ],
    faq: [
      {
        q: "Je marche lentement et je me fatigue vite. Est-ce possible ?",
        a: "Oui. Le trajet et la durée s'adaptent à vous : dix minutes jusqu'au banc d'en face comptent autant qu'une longue balade.",
      },
      {
        q: "Que se passe-t-il s'il pleut ?",
        a: "La rencontre a lieu chez vous ou dans un café, ou nous la déplaçons à un autre jour si vous préférez.",
      },
    ],
    image: {
      src: "/images/promenades-sorties.jpg",
      alt: "Un homme en fauteuil roulant montre quelque chose du doigt à la femme qui se promène avec lui dans une allée de parc, au bord de l'eau.",
    },
  },
  {
    slug: "aide-informatique-administrative",
    name: "Aide informatique et administrative",
    title: "Aide informatique et administrative à domicile à Troyes",
    categories: ["compagnie"],
    short: "Le téléphone, les e-mails, un appel vidéo avec les petits-enfants, les papiers du quotidien.",
    description:
      "Aide informatique et administrative à domicile à Troyes : téléphone, tablette, démarches en ligne et papiers du quotidien, expliqués avec patience. Seniors et débutants bienvenus.",
    seniors:
      "Beaucoup de seniors n'ont jamais eu personne pour leur montrer. Nous reprenons depuis le début, sans jargon, autant de fois qu'il le faut.",
    intro: [
      "Prendre rendez-vous chez le médecin, consulter son compte, déclarer ses impôts : presque tout passe désormais par un écran. Quand personne n'est là pour montrer, on finit par renoncer.",
      "Nous venons chez vous, sur votre propre appareil, et nous prenons le temps. Le but n'est pas de faire à votre place, mais que vous sachiez refaire seul la prochaine fois, avec un mémo écrit si vous le souhaitez.",
    ],
    includesTitle: "Ce que nous faisons ensemble",
    includes: [
      "Prendre en main un smartphone, une tablette ou un ordinateur",
      "Envoyer un e-mail, une photo, passer un appel vidéo",
      "Prendre un rendez-vous médical en ligne",
      "Faire une démarche sur un site administratif",
      "Trier le courrier et classer les papiers",
      "Repérer les messages et appels frauduleux",
    ],
    limits:
      "Nous vous aidons à comprendre et à faire vos démarches. Nous ne gérons pas vos comptes à votre place et nous ne conservons aucun de vos mots de passe.",
    faq: [
      {
        q: "Je n'ai jamais utilisé d'ordinateur. Est-ce trop tard ?",
        a: "Non. Nous partons de ce que vous voulez faire, par exemple voir vos petits-enfants en vidéo, et nous avançons une étape à la fois.",
      },
      {
        q: "Pouvez-vous installer ou réparer du matériel ?",
        a: "Nous aidons à régler et à utiliser vos appareils. Pour une panne ou une installation technique, nous vous orientons vers un professionnel.",
      },
    ],
    image: {
      src: "/images/aide-informatique-administrative.jpg",
      alt: "Une jeune femme montre quelque chose sur une tablette à un homme âgé souriant, à la table de la salle à manger.",
    },
  },
  {
    slug: "jeux-de-societe",
    name: "Jeux de société",
    title: "Jeux de société à domicile à Troyes",
    categories: ["compagnie"],
    short: "Belote, Scrabble, dominos ou mots croisés, avec quelqu'un qui aime jouer.",
    description:
      "Jeux de société à domicile à Troyes : belote, Scrabble, dominos, mots croisés avec un partenaire de jeu. Un moment convivial, apprécié des personnes âgées ou isolées.",
    seniors:
      "Pour une personne âgée, jouer entretient la mémoire et l'attention, et donne surtout une bonne raison de recevoir quelqu'un.",
    intro: [
      "Il manque souvent un partenaire pour sortir le jeu de cartes. Nous venons avec l'envie de jouer : une belote, un Scrabble, une partie de dominos ou la grille de mots croisés du journal.",
      "Jouer, c'est aussi compter, se souvenir, chercher le bon mot. Un moment agréable qui entretient la mémoire et l'attention sans en avoir l'air.",
    ],
    includesTitle: "Ce que nous faisons ensemble",
    includes: [
      "Jeux de cartes : belote, rami, crapette, réussites",
      "Scrabble, dominos, dames, petits chevaux",
      "Mots croisés, mots fléchés et sudoku",
      "Puzzles et jeux de mémoire",
      "Un nouveau jeu à découvrir, si le cœur vous en dit",
    ],
    faq: [
      {
        q: "Faut-il avoir les jeux chez soi ?",
        a: "Non. Dites-nous ce que vous aimez : la personne qui vient vous voir peut apporter un jeu.",
      },
    ],
    image: {
      src: "/images/jeux-de-societe.jpg",
      alt: "Une dame âgée pose une lettre sur un plateau de Scrabble, sur une terrasse au soleil, face à une femme qui éclate de rire.",
    },
  },
  {
    slug: "sorties-culturelles",
    name: "Sorties culturelles",
    title: "Sorties culturelles accompagnées à Troyes",
    categories: ["compagnie"],
    short: "Un musée, une exposition, un concert ou le cinéma, avec quelqu'un pour en parler à la sortie.",
    description:
      "Sorties culturelles accompagnées à Troyes : musée, exposition, concert, cinéma. Nous venons vous chercher et nous y allons ensemble.",
    seniors:
      "Pour une personne âgée, nous repérons les accès, les places assises et les horaires calmes, et nous prévoyons des pauses.",
    intro: [
      "Aller seul au musée ou au concert n'a pas la même saveur. Et puis il y a le trajet, les marches, la peur de se fatiguer. Résultat : on n'y va plus.",
      "Nous choisissons la sortie avec vous, nous nous occupons des horaires et nous y allons ensemble, de votre porte à votre porte. Le meilleur moment est souvent celui d'après, quand on en parle autour d'un verre.",
    ],
    includesTitle: "Ce que nous faisons ensemble",
    includes: [
      "Musées, expositions et visites du patrimoine",
      "Concerts, théâtre et conférences",
      "Séances de cinéma en journée",
      "Médiathèque et rencontres d'auteurs",
      "Repérage des accès, des places assises et des horaires calmes",
    ],
    limits: "Les billets et les consommations sont à la charge de la personne accompagnée.",
    faq: [
      {
        q: "Qui choisit la sortie ?",
        a: "Vous. Nous pouvons aussi vous proposer des idées selon vos goûts et le programme du moment.",
      },
    ],
    image: {
      src: "/images/sorties-culturelles.jpg",
      alt: "Une dame âgée montre un détail d'un vitrail ancien à l'homme qui l'accompagne, dans un musée.",
    },
  },
  {
    slug: "accompagnement-rendez-vous",
    name: "Accompagnement aux rendez-vous",
    title: "Accompagnement aux rendez-vous médicaux à Troyes",
    categories: ["compagnie"],
    short: "Vous accompagner chez le médecin, à la banque ou dans une administration, et attendre à vos côtés.",
    description:
      "Accompagnement aux rendez-vous médicaux à Troyes, et aussi à la banque ou chez le coiffeur : quelqu'un vient vous chercher, attend avec vous et vous raccompagne.",
    seniors:
      "Pour une personne âgée, être accompagnée à un rendez-vous médical rassure aussi les enfants qui habitent loin : quelqu'un était là et peut raconter.",
    intro: [
      "Un rendez-vous, ce n'est pas seulement le rendez-vous : il faut s'y rendre, trouver le bon bâtiment, patienter, puis rentrer. Y aller à deux enlève beaucoup d'appréhension.",
      "Nous venons vous chercher chez vous, nous faisons le trajet ensemble, nous attendons à vos côtés et nous vous raccompagnons. Si vous le souhaitez, nous notons ce qui a été dit pour que vous puissiez le relire ou le transmettre à vos proches.",
    ],
    includesTitle: "Où nous vous accompagnons",
    includes: [
      "Chez le médecin, le dentiste, l'opticien ou à l'hôpital",
      "À la banque, chez le notaire ou à la mairie",
      "Chez le coiffeur ou le pédicure",
      "À la pharmacie ou à La Poste",
      "Trajet à pied, en bus ou en taxi, selon ce qui vous convient",
    ],
    limits:
      "Nous vous accompagnons et nous patientons avec vous. Nous n'assistons pas aux consultations sans votre accord et nous ne donnons aucun avis médical.",
    faq: [
      {
        q: "Pouvez-vous me conduire en voiture ?",
        a: "Pour un trajet en voiture avec chauffeur, voyez notre service de transport accompagné. L'accompagnement aux rendez-vous se fait à pied, en bus ou en taxi.",
      },
      {
        q: "Ma fille habite loin. Peut-elle être tenue au courant ?",
        a: "Oui, si vous êtes d'accord. Nous pouvons lui transmettre un compte rendu simple après le rendez-vous.",
      },
    ],
    image: {
      src: "/images/accompagnement-rendez-vous.jpg",
      alt: "Un homme avec une canne anglaise sort d'un centre médical en discutant avec la femme qui l'accompagne et porte son dossier.",
    },
  },
  {
    slug: "aide-aux-courses",
    name: "Aide aux courses",
    title: "Aide aux courses à domicile à Troyes",
    categories: ["compagnie", "conciergerie"],
    short: "Aller ensemble au marché ou au supermarché, ou faire les courses pour vous et les ranger.",
    description:
      "Aide aux courses à Troyes : nous y allons avec vous, ou nous les faisons et vous les livrons à domicile, sacs rangés. Pour tous, quel que soit votre âge. Devis gratuit.",
    seniors:
      "Pour une personne âgée, l'aide aux courses règle la question des sacs et des étages, et garde le plaisir de choisir soi-même.",
    intro: [
      "Les courses, c'est d'abord une question de bras : les packs d'eau, les sacs, les étages. C'est aussi une sortie, quand on aime choisir soi-même ses fruits ou échanger trois mots avec le boucher.",
      "Deux formules, selon votre envie du jour. Nous y allons ensemble, à votre pas, et nous portons. Ou vous nous confiez la liste : nous faisons les courses, nous les montons et nous les rangeons avec vous.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Courses accompagnées au marché, au supermarché ou chez les commerçants",
      "Courses faites pour vous à partir de votre liste",
      "Portage jusqu'à la cuisine et rangement",
      "Passage à la pharmacie, à la boulangerie ou au pressing",
      "Une fois de temps en temps ou chaque semaine, le même jour",
    ],
    limits: "Le montant des achats reste à votre charge. Vous réglez en caisse ou sur présentation du ticket.",
    fits: [
      "Porter les sacs et monter les étages est difficile, ou impossible en fauteuil",
      "Vous aimez choisir vous-même, mais plus y aller seul",
      "Vous voulez que le réfrigérateur d'un proche soit plein, même à distance",
    ],
    notFor:
      "Sésame n'est pas un service de livraison de supermarché. Nous faisons vos courses avec vous ou pour vous, dans vos magasins, et nous les rangeons.",
    faq: [
      {
        q: "Comment payez-vous mes courses quand je ne viens pas ?",
        a: "Nous convenons ensemble du mode de règlement dès votre demande. Le ticket de caisse vous est remis à chaque fois.",
      },
      {
        q: "Pouvez-vous aller dans mes magasins habituels ?",
        a: "Oui. Nous allons là où vous avez vos habitudes, et nous respectons vos marques et vos produits préférés.",
      },
    ],
    image: {
      src: "/images/aide-aux-courses.jpg",
      alt: "Un homme âgé choisit des tomates sous une halle de marché, à côté d'une jeune femme qui porte le panier en riant.",
    },
  },
  {
    slug: "preparation-repas",
    name: "Préparation des repas",
    title: "Préparation de repas à domicile à Troyes",
    categories: ["compagnie", "conciergerie"],
    short: "Cuisiner à deux la recette de toujours, ou préparer pour vous les repas de la semaine.",
    description:
      "Préparation de repas à domicile à Troyes : cuisiner ensemble ou préparer vos repas de la semaine, selon vos goûts. 50 % de crédit d'impôt, devis gratuit.",
    seniors:
      "Pour une personne âgée qui vit seule, quelqu'un en cuisine redonne l'envie de se mettre à table et de manger varié.",
    intro: [
      "Cuisiner pour soi seul, on s'en lasse. On saute un repas, on se contente d'une tartine. Avoir quelqu'un en cuisine redonne l'envie de se mettre à table.",
      "Nous cuisinons chez vous, avec vos ustensiles et selon vos goûts. Ensemble, si vous aimez mettre la main à la pâte, ou pour vous : plusieurs plats préparés d'avance, étiquetés, prêts à réchauffer.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Préparer le repas du jour et le partager avec vous, si vous le souhaitez",
      "Cuisiner d'avance plusieurs repas pour la semaine",
      "Retrouver une recette de famille et la refaire ensemble",
      "Établir les menus et la liste de courses",
      "Ranger et laisser la cuisine propre",
    ],
    limits:
      "Nous préparons les repas et nous pouvons les partager avec vous. Nous n'aidons pas à la prise des repas et nous n'élaborons pas de régimes sur prescription.",
    fits: [
      "Vous n'avez plus l'envie, le temps ou la possibilité de cuisiner",
      "Vous aimeriez retrouver vos plats, faits chez vous",
      "Vous préférez des repas maison à des plateaux livrés",
    ],
    notFor:
      "Sésame n'est pas un traiteur. Nous cuisinons chez vous et pour vous, pas pour une réception.",
    faq: [
      {
        q: "Tenez-vous compte de mes habitudes alimentaires ?",
        a: "Oui. Dites-nous ce que vous aimez, ce que vous évitez et comment vous avez l'habitude de manger : les menus sont décidés avec vous.",
      },
    ],
    image: {
      src: "/images/preparation-repas.jpg",
      alt: "Un homme remue une poêle en souriant pendant qu'une femme, l'avant-bras dans le plâtre, goûte le plat à la cuillère en bois.",
    },
  },
  {
    slug: "garde-de-nuit",
    name: "Garde de nuit",
    title: "Garde de nuit à domicile à Troyes",
    categories: ["compagnie", "conciergerie"],
    short: "Une personne de confiance à la maison pendant la nuit, pour dormir tranquille.",
    description:
      "Garde de nuit à domicile à Troyes : une personne de confiance reste chez vous la nuit pour vous rassurer, vous et vos proches. Présence non médicale.",
    seniors:
      "La garde de nuit est surtout demandée pour une personne âgée seule la nuit, au retour d'une hospitalisation ou pendant l'absence de ses proches.",
    intro: [
      "La nuit, tout paraît plus compliqué : un bruit, une inquiétude, la peur de se lever seul. Savoir que quelqu'un dort ou veille dans la pièce d'à côté suffit souvent à retrouver le sommeil.",
      "Cette garde de nuit, sans soins, s'organise au cas par cas : une nuit ponctuelle quand la famille s'absente, quelques nuits après un retour à la maison, ou des nuits régulières. Nous en parlons d'abord avec vous et vos proches.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Une présence rassurante du soir au matin",
      "Quelqu'un à qui parler si le sommeil ne vient pas",
      "Un coup de main pour une tisane ou un verre d'eau",
      "L'appel à vos proches ou aux secours en cas de besoin",
      "Un mot à la famille le matin, si vous le souhaitez",
    ],
    limits:
      "C'est une présence, pas une garde médicalisée. Nous n'assurons ni soins, ni aide au lever et au coucher, ni prise de médicaments. Si la situation le demande, nous vous orientons vers un service d'aide ou de soins à domicile.",
    fits: [
      "Vous dormez mal depuis que vous êtes seul la nuit",
      "Votre famille s'absente quelques jours",
      "Vous rentrez chez vous après une hospitalisation et les premières nuits vous inquiètent",
    ],
    notFor:
      "Sésame n'est pas un service de garde-malade. La garde de nuit s'adresse aux personnes qui n'ont besoin ni de soins, ni d'aide pour se lever.",
    faq: [
      {
        q: "La personne dort-elle sur place ?",
        a: "Oui, dans une pièce proche de la vôtre. Elle reste disponible si vous l'appelez pendant la nuit.",
      },
      {
        q: "Peut-on réserver une seule nuit ?",
        a: "Oui. Prévenez-nous le plus tôt possible pour que nous puissions vous présenter la personne avant.",
      },
    ],
    image: {
      src: "/images/garde-de-nuit.jpg",
      alt: "Le soir, une dame âgée dans son fauteuil, une tisane à la main, rit avec une femme assise sur le canapé, un livre sur les genoux.",
    },
    onRequest: true,
  },
  {
    slug: "aide-menagere-repassage",
    name: "Aide ménagère et repassage",
    title: "Aide ménagère à domicile à Troyes : ménage et repassage",
    categories: ["conciergerie"],
    short: "L'entretien courant de la maison et du linge, par une personne que vous connaissez.",
    description:
      "Aide ménagère à domicile à Troyes : ménage et repassage par une personne de confiance, toujours la même. 50 % de crédit d'impôt, devis gratuit.",
    seniors:
      "Pour une personne âgée, l'aide ménagère prend d'abord en charge ce qui devient risqué : l'escabeau, les charges lourdes, les sols mouillés.",
    intro: [
      "Passer l'aspirateur sous les meubles, changer les draps, repasser la pile de la semaine : quand le temps manque, que l'âge avance ou que le corps ne suit plus, ce sont ces gestes-là qui pèsent en premier. Les confier à une aide ménagère, c'est garder son énergie pour le reste.",
      "Nous commençons par faire le tour de la maison avec vous. Vous nous dites ce qui compte, vos produits, vos habitudes, et ce à quoi il ne faut pas toucher. Ensuite, c'est la même personne qui revient, le jour convenu.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Sols, poussières, cuisine, salle de bains et sanitaires",
      "Changement des draps et entretien du linge",
      "Repassage, pliage et rangement dans les armoires",
      "Aération, poubelles et petits rangements",
      "Passage ponctuel ou régulier, chaque semaine ou tous les quinze jours",
    ],
    fits: [
      "Le temps ou l'énergie manquent pour l'entretien de la maison",
      "Vous voulez la même personne à chaque passage, pas une équipe qui change",
      "Vous organisez l'aide d'un proche sans habiter sur place",
    ],
    notFor:
      "Sésame n'est pas une entreprise de nettoyage. Nous ne faisons ni grand ménage de remise en état, ni fin de chantier, ni entretien de bureaux ou de locations.",
    faq: [
      {
        q: "Faut-il fournir les produits et le matériel ?",
        a: "Oui, la personne utilise vos produits et votre matériel. Si quelque chose manque, nous pouvons l'ajouter à vos prochaines courses.",
      },
      {
        q: "Est-ce toujours la même personne qui vient ?",
        a: "Oui. Si elle est absente, nous vous prévenons et nous vous proposons une autre date ou un remplaçant que vous acceptez.",
      },
    ],
    image: {
      src: "/images/aide-menagere-repassage.jpg",
      alt: "Une femme repasse une chemise près de la fenêtre et plaisante avec la cliente qui travaille sur son ordinateur, à la table du salon.",
    },
  },
  {
    slug: "nettoyage-vitres",
    name: "Nettoyage de vitres",
    title: "Nettoyage de vitres à domicile à Troyes",
    categories: ["conciergerie"],
    short: "Fenêtres, baies vitrées et vérandas, sans que vous ayez à monter sur un escabeau.",
    description:
      "Nettoyage de vitres à domicile à Troyes : fenêtres, baies vitrées, vérandas et miroirs, sans monter sur un escabeau. 50 % de crédit d'impôt, devis gratuit.",
    seniors:
      "Pour une personne âgée, c'est d'abord une chute évitée : plus besoin de monter sur un escabeau.",
    intro: [
      "Monter sur un escabeau, tendre les bras, se pencher au-dehors : laver les vitres est une corvée pour tout le monde, et un vrai risque pour certains. Alors on repousse, et la maison s'assombrit.",
      "Nous nous occupons des vitres, des encadrements et des rebords, à l'intérieur comme à l'extérieur lorsqu'ils sont accessibles en sécurité. Une intervention à la demande, ou à chaque changement de saison.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Fenêtres et portes-fenêtres, intérieur et extérieur",
      "Baies vitrées et vérandas",
      "Encadrements, rebords et rails",
      "Miroirs et portes vitrées",
      "À la demande ou plusieurs fois par an",
    ],
    limits: "Les vitres en hauteur qui exigent une nacelle ou un travail sur corde ne sont pas prises en charge.",
    fits: [
      "Vous ne voulez pas, ou ne pouvez pas, monter sur un escabeau",
      "Vous avez quelques fenêtres ou une véranda à entretenir, chez vous",
      "Vous souhaitez regrouper les vitres avec le ménage ou d'autres services",
    ],
    notFor:
      "Sésame n'est pas une société de nettoyage de vitres : pas de vitrines de commerces, de façades vitrées ni de travaux en hauteur.",
    faq: [
      {
        q: "Puis-je demander les vitres en même temps que le ménage ?",
        a: "Oui. Les deux peuvent être regroupés lors d'un même passage, précisez-le simplement dans votre demande.",
      },
    ],
    image: {
      src: "/images/nettoyage-vitres.jpg",
      alt: "Un homme nettoie une porte-fenêtre à la raclette et discute avec le propriétaire, une tasse de café à la main.",
    },
  },
  {
    slug: "jardinage",
    name: "Jardinage",
    title: "Jardinage à domicile à Troyes : tonte, taille, entretien",
    categories: ["conciergerie"],
    short: "Tonte, taille, désherbage et plantations, pour continuer à profiter du jardin.",
    description:
      "Jardinage à domicile à Troyes : tonte, taille des haies, désherbage, plantations. Gardez un beau jardin sans y passer vos week-ends. 50 % de crédit d'impôt.",
    seniors:
      "Pour une personne âgée, l'aide au jardinage permet de garder son jardin, et souvent sa maison, sans s'épuiser à la tonte et à la taille.",
    intro: [
      "Un jardin, c'est des années de soin. Le voir s'ensauvager parce que le temps manque, que la tondeuse est devenue trop lourde ou que l'on ne peut plus s'agenouiller, c'est un crève-cœur.",
      "Nous prenons en charge l'entretien courant, selon vos consignes. Et si vous aimez jardiner, nous faisons le gros du travail pendant que vous gardez le plaisir : choisir les plants, tailler les rosiers, cueillir les tomates.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Tonte de la pelouse et ramassage",
      "Taille des haies, des arbustes et des rosiers",
      "Désherbage des massifs, des allées et du potager",
      "Plantations, arrosage et entretien des jardinières",
      "Ramassage des feuilles et évacuation des déchets verts",
    ],
    limits: "L'élagage en hauteur et l'abattage d'arbres ne sont pas pris en charge.",
    fits: [
      "Vous aimez votre jardin, mais la tonte et la taille vous prennent trop de temps ou d'énergie",
      "Vous voulez garder la main, avec quelqu'un qui suit vos consignes",
      "Vous cherchez un passage régulier, pas un chantier",
    ],
    notFor:
      "Sésame n'est pas un paysagiste. Nous ne faisons ni création de jardin, ni élagage, ni abattage, ni pose de clôture ou de terrasse.",
    faq: [
      {
        q: "Avec quel matériel travaillez-vous ?",
        a: "Avec le vôtre s'il est en état, ou avec du matériel apporté pour l'occasion. Nous le précisons dans le devis.",
      },
      {
        q: "Je n'ai qu'un balcon. Est-ce possible ?",
        a: "Bien sûr. Jardinières, plantes en pots et rempotage font partie du service.",
      },
    ],
    image: {
      src: "/images/jardinage.jpg",
      alt: "Un homme taille une haie à la cisaille, sous les indications d'une femme en chapeau de paille qui tient un panier de roses.",
    },
  },
  {
    slug: "portage-repas",
    name: "Portage de repas",
    title: "Portage de repas à domicile à Troyes",
    categories: ["conciergerie"],
    short: "Des repas complets livrés chez vous, par quelqu'un qui prend le temps de dire bonjour.",
    description:
      "Portage de repas à domicile à Troyes : livraison de repas complets chez vous, à la fréquence de votre choix, par quelqu'un qui prend de vos nouvelles. Devis gratuit.",
    seniors:
      "Pour une personne âgée, le portage de repas est aussi un passage régulier : quelqu'un entre, prend des nouvelles et remarque si quelque chose ne va pas.",
    intro: [
      "Quand cuisiner tous les jours devient une corvée, la livraison de repas permet de continuer à bien manger sans y penser. Entrée, plat, dessert : il n'y a plus qu'à réchauffer.",
      "Chez Sésame, la livraison n'est pas un sac déposé sur le paillasson. La personne entre, range les repas au réfrigérateur si vous le voulez, et prend des nouvelles. Pour les proches qui habitent loin, c'est aussi un passage régulier qui rassure.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Des repas complets, choisis selon vos goûts",
      "Une livraison chez vous, à heure régulière",
      "Le rangement au réfrigérateur, si vous le souhaitez",
      "Quelques jours par semaine ou tous les jours",
      "Une formule que vous pouvez suspendre pendant vos absences",
    ],
    limits:
      "Nous livrons les repas. Nous n'aidons pas à la prise des repas et nous ne préparons pas de menus sur prescription médicale.",
    fits: [
      "Cuisiner chaque jour vous pèse, ou vous mangez moins bien qu'avant",
      "Vous appréciez qu'on prenne de vos nouvelles au passage",
      "Vos proches, loin de Troyes, veulent être sûrs que vous mangez correctement",
    ],
    notFor:
      "Sésame n'est pas un service de livraison de restaurants : pas de commande à la minute, ni de livraison en trente minutes le soir.",
    faq: [
      {
        q: "Peut-on commander pour quelques jours seulement ?",
        a: "Oui. La livraison peut être ponctuelle, par exemple au retour d'un séjour ou pendant l'absence d'un proche.",
      },
    ],
    image: {
      src: "/images/portage-repas.jpg",
      alt: "Sur le pas de la porte, une femme remet en riant un sac de repas à un homme âgé en chemise à carreaux.",
    },
  },
  {
    slug: "transport-accompagne",
    name: "Transport accompagné",
    title: "Transport accompagné à Troyes : personnes âgées ou à mobilité réduite",
    categories: ["conciergerie"],
    short: "Nous venons vous chercher, nous vous conduisons et nous vous raccompagnons jusqu'à votre porte.",
    description:
      "Transport accompagné à Troyes pour personnes âgées ou à mobilité réduite : un chauffeur vient vous chercher en voiture, vous attend et vous raccompagne jusqu'à votre porte.",
    seniors:
      "Pour une personne âgée qui ne conduit plus, c'est retrouver le coiffeur, le marché et les déjeuners en famille sans rien demander à personne.",
    intro: [
      "Ne pas conduire, ou ne plus conduire, ne devrait pas vouloir dire ne plus sortir. Un déjeuner chez des amis, le coiffeur, une course à faire à l'autre bout de la ville : tout cela redevient simple quand quelqu'un s'occupe du trajet.",
      "La différence avec un taxi tient en un mot : accompagné. Nous sonnons chez vous, nous vous aidons à vous installer, nous attendons sur place si besoin et nous vous raccompagnons jusqu'à votre porte, sacs compris.",
    ],
    includesTitle: "Pour quels trajets",
    includes: [
      "Rendez-vous chez le médecin, le coiffeur ou le notaire",
      "Courses, marché et magasins",
      "Déjeuner en famille ou visite à un proche",
      "Gare, pour un départ ou une arrivée",
      "Sorties et loisirs dans la région",
    ],
    limits:
      "Ce n'est ni une ambulance, ni un transport sanitaire. Les trajets qui demandent un véhicule médicalisé ou une surveillance ne sont pas pris en charge.",
    fits: [
      "Vous ne conduisez pas, ou plus volontiers",
      "Vous avez besoin d'un bras pour monter, descendre et porter vos affaires",
      "Vous voulez que quelqu'un attende sur place et vous raccompagne",
    ],
    notFor:
      "Sésame n'est ni un taxi, ni un VTC, ni une ambulance : pas de course à la volée, pas de transport sanitaire, pas de trajet pris en charge par l'Assurance maladie.",
    faq: [
      {
        q: "Puis-je emporter mon déambulateur ou mon fauteuil pliant ?",
        a: "Oui, précisez-le au moment de réserver pour que le véhicule soit adapté.",
      },
      {
        q: "Combien de temps à l'avance faut-il réserver ?",
        a: "Le plus tôt est le mieux, surtout pour un rendez-vous à heure fixe. Appelez-nous, nous vous disons tout de suite ce qui est possible.",
      },
    ],
    image: {
      src: "/images/transport-accompagne.jpg",
      alt: "Un homme tend le bras à une dame souriante qui sort d'une voiture garée dans une rue calme.",
    },
  },
  {
    slug: "repit-aidants",
    name: "Répit des aidants",
    title: "Répit des aidants à Troyes : relais à domicile",
    categories: ["conciergerie"],
    short: "Quelques heures de présence auprès de votre proche, pour que vous puissiez souffler.",
    description:
      "Répit des aidants à Troyes : une personne de confiance prend le relais à domicile auprès de votre proche, quelques heures, pour vous laisser souffler. Présence non médicale.",
    seniors:
      "Si vous aidez un parent âgé, quelques heures de relais chaque semaine suffisent souvent à tenir dans la durée.",
    intro: [
      "Quand on s'occupe chaque jour d'un conjoint ou d'un parent, on ne s'accorde plus rien : un rendez-vous pour soi, un déjeuner avec une amie, une après-midi sans surveiller l'heure. Ce temps de répit n'est pas un luxe, c'est ce qui permet de tenir.",
      "Sésame prend le relais quelques heures, chez vous. Votre proche n'est pas seul : quelqu'un discute avec lui, partage un café, l'accompagne pour un tour dehors. Vous partez l'esprit tranquille, et vous revenez reposé.",
    ],
    includesTitle: "Ce que comprend le service",
    includes: [
      "Une présence de quelques heures, en journée",
      "Conversation, lecture, jeux ou promenade",
      "Un repas ou un goûter partagé",
      "Une demi-journée ponctuelle ou un créneau fixe chaque semaine",
      "Un mot à votre retour sur le déroulement de l'après-midi",
    ],
    limits:
      "C'est une présence de convivialité. Nous n'assurons ni soins, ni toilette, ni prise de médicaments, et nous ne remplaçons pas un accueil de jour médicalisé. Si votre proche a besoin d'une aide plus importante, nous vous orientons vers les services compétents.",
    fits: [
      "Vous vous occupez chaque jour d'un conjoint ou d'un parent",
      "Vous avez besoin de quelques heures pour vous, sans culpabiliser",
      "Votre proche est plus à l'aise chez lui que dans une structure",
    ],
    notFor:
      "Sésame n'est ni un accueil de jour, ni un service de garde médicalisée.",
    faq: [
      {
        q: "Mon proche a des troubles de la mémoire. Est-ce possible ?",
        a: "Parlons-en d'abord. Selon sa situation, nous vous dirons franchement si une présence de convivialité est adaptée ou s'il vaut mieux vous orienter vers une structure spécialisée.",
      },
      {
        q: "Est-ce la même personne à chaque fois ?",
        a: "Oui. C'est essentiel pour que votre proche se sente en confiance, et pour vous aussi.",
      },
    ],
    image: {
      src: "/images/repit-aidants.jpg",
      alt: "Un homme âgé regarde un album photo en riant avec une femme sur le canapé, pendant que son épouse, manteau sur le dos, s'apprête à sortir.",
    },
  },
];

const bySlug = new Map<string, Service>(services.map((s) => [s.slug, s]));

/**
 * The section a service page lives in. Anything that is part of the concierge
 * offer is filed there, even when it is also a companionship activity.
 */
export const pillarOf = (service: Service): "compagnie" | "aide-a-domicile" =>
  service.categories.includes("conciergerie") ? "aide-a-domicile" : "compagnie";

export const servicePath = (service: Service) => `/${pillarOf(service)}/${service.slug}`;

export function getService(slug: string): Service | undefined {
  return bySlug.get(slug);
}

export function servicesIn(category: ServiceCategory): Service[] {
  return services.filter((s) => s.categories.includes(category));
}

/** Other services of the same family, for the "see also" block. */
export function relatedServices(service: Service, count = 3): Service[] {
  const same = services.filter(
    (s) => s.slug !== service.slug && s.categories.some((c) => service.categories.includes(c)),
  );
  const start = same.findIndex((s) => serviceSlugs.indexOf(s.slug) > serviceSlugs.indexOf(service.slug));
  const ordered = start === -1 ? same : [...same.slice(start), ...same.slice(0, start)];
  return ordered.slice(0, count);
}

/**
 * Activity keys stored on leads before the move to France, and the slugs some
 * services had before they were renamed. Kept so the CRM can still name them.
 */
const legacyKeys: Record<string, ServiceSlug> = {
  conversa: "conversation-lecture",
  passeios: "promenades-sorties",
  informatica: "aide-informatique-administrative",
  jogos: "jeux-de-societe",
  compras: "aide-aux-courses",
  cozinha: "preparation-repas",
  cultura: "sorties-culturelles",
  consultas: "accompagnement-rendez-vous",
  noite: "garde-de-nuit",
  // Slugs used before the services took the names people search for.
  "presence-de-nuit": "garde-de-nuit",
  "menage-repassage": "aide-menagere-repassage",
  "lavage-vitres": "nettoyage-vitres",
  "livraison-repas": "portage-repas",
  "relais-aidants": "repit-aidants",
};

/** Display name for a key stored on a lead. Unknown keys are shown as they are. */
export function serviceName(key: string): string {
  return getService(legacyKeys[key] ?? key)?.name ?? key;
}
