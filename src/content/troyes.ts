import type { OfferSlug } from "./offers";
import type { Faq, ServiceSlug } from "./services";

/**
 * Sésame works in Troyes and around it, and nowhere else. Everything local is
 * here: the area served, and one paragraph per offer and per service that
 * could only have been written about Troyes.
 */
type Area = {
  name: string;
  /** With its preposition. */
  at: string;
  of: string;
  /** How the served area is called in running text. */
  around: string;
  postalCode: string;
  department: string;
  departmentCode: string;
  region: string;
  /** Centre of the served area, for structured data. */
  geo: { latitude: number; longitude: number };
  description: string;
  intro: string[];
  districts: string[];
  /** Neighbouring communes that are served. */
  communes: { name: string; postalCode: string }[];
  offers: Record<OfferSlug, string>;
  services: Record<ServiceSlug, string>;
  faq: Faq[];
};

export const area: Area = {
  name: "Troyes",
  at: "à Troyes",
  of: "de Troyes",
  around: "Troyes et son agglomération",
  postalCode: "10000",
  department: "Aube",
  departmentCode: "10",
  region: "Grand Est",
  geo: { latitude: 48.2973, longitude: 4.0744 },
  description:
    "Services à la personne à Troyes et dans son agglomération : aide à domicile non médicale (ménage, courses, repas, jardinage, transport accompagné) et compagnie, pour tous. 50 % de crédit d'impôt.",
  intro: [
    "Sésame est né à Troyes. Une ville à taille humaine, où l'on se croise au marché des Halles et où l'on connaît encore ses voisins, mais où l'on manque souvent de quelqu'un sur qui compter : pour tenir la maison quand le temps ou les forces manquent, pour sortir quand on ne conduit pas, ou simplement pour ne pas rester seul.",
    "Nous venons chez vous pour un coup de main dans la maison et au jardin, des courses, un trajet, ou un moment de compagnie et une promenade au parc des Moulins. Que vous soyez âgé, en fauteuil, en convalescence ou simplement débordé. Vous retrouvez la même personne à chaque visite, et un seul interlocuteur organise tout le reste.",
  ],
  districts: [
    "Centre-ville et Bouchon de Champagne",
    "Les Chartreux",
    "Les Marots",
    "Point du Jour",
    "Blanqui",
    "Jules-Guesde",
    "Les Sénardes",
    "Les Vassaules",
    "Trévois",
    "Les Tauxelles",
    "Vouldy",
    "Croncels",
  ],
  communes: [
    { name: "Sainte-Savine", postalCode: "10300" },
    { name: "Saint-André-les-Vergers", postalCode: "10120" },
    { name: "La Chapelle-Saint-Luc", postalCode: "10600" },
    { name: "Saint-Julien-les-Villas", postalCode: "10800" },
    { name: "Pont-Sainte-Marie", postalCode: "10150" },
    { name: "Les Noës-près-Troyes", postalCode: "10420" },
    { name: "Rosières-près-Troyes", postalCode: "10430" },
    { name: "Saint-Parres-aux-Tertres", postalCode: "10410" },
    { name: "Bréviandes", postalCode: "10450" },
    { name: "Saint-Germain", postalCode: "10120" },
    { name: "La Rivière-de-Corps", postalCode: "10440" },
    { name: "Creney-près-Troyes", postalCode: "10150" },
  ],
  offers: {
    "compagnie-ponctuelle":
      "À Troyes, une visite ponctuelle peut prendre mille formes : un café en terrasse dans le Bouchon de Champagne, une matinée aux Halles, une exposition au musée d'Art moderne ou un après-midi de belote à la maison, à Sainte-Savine comme à Saint-Julien-les-Villas. Nous venons vous chercher chez vous et nous vous y raccompagnons.",
    "compagnie-hebdomadaire":
      "Chaque semaine, la même personne vient vous voir, où que vous habitiez dans l'agglomération troyenne. Le jeudi au marché des Halles, le mardi au parc des Moulins quand il fait beau, à la maison autour d'un Scrabble quand il pleut : le programme se décide à deux, et il change avec les saisons.",
    "aide-a-domicile":
      "Maison à pans de bois du centre historique, appartement des Chartreux ou pavillon avec jardin à Rosières-près-Troyes : chaque logement a ses contraintes, et nous en tenons compte. Nous intervenons dans Troyes et dans les communes voisines.",
  },
  services: {
    "conversation-lecture":
      "À Troyes, la visite a lieu chez vous, aux Chartreux comme à Sainte-Savine, ou autour d'un café dans le Bouchon de Champagne. Certains aiment qu'on leur lise L'Est-Éclair du jour. D'autres préfèrent raconter le Troyes de la bonneterie, quand les usines rythmaient la vie des quartiers.",
    "promenades-sorties":
      "Troyes se prête bien à la marche tranquille. Le parc des Moulins et le jardin du Rocher offrent des allées plates et des bancs à l'ombre. La Vallée Suisse suit le tracé des anciens remparts, et les quais longent la Seine et le canal du Trévois. Pour changer d'air, nous pouvons aussi flâner dans les ruelles du Bouchon de Champagne, entre les maisons à pans de bois.",
    "aide-informatique-administrative":
      "Prendre rendez-vous en ligne au centre hospitalier de Troyes, réserver une place au Théâtre de Champagne, faire une démarche auprès de la mairie ou du Département de l'Aube, suivre l'actualité locale sur tablette : nous partons de vos besoins de tous les jours, chez vous, à Troyes ou dans l'agglomération.",
    "jeux-de-societe":
      "Belote, tarot ou Scrabble : nous venons jouer chez vous, à Troyes comme à Saint-André-les-Vergers ou à Pont-Sainte-Marie. Et si vous aimez voir du monde, nous pouvons vous accompagner à une après-midi jeux de votre quartier ou à la médiathèque Jacques-Chirac.",
    "sorties-culturelles":
      "Troyes est une ville d'art et d'histoire, et il serait dommage de ne plus en profiter. Le musée d'Art moderne, la Cité du Vitrail, la Maison de l'Outil et de la Pensée Ouvrière, le musée de Vauluisant, les vitraux de la cathédrale Saint-Pierre-et-Saint-Paul, une soirée au Théâtre de Champagne ou à la Madeleine, un concert des Nuits de Champagne à l'automne : nous regardons le programme ensemble.",
    "accompagnement-rendez-vous":
      "Nous vous accompagnons au centre hospitalier de Troyes, à la polyclinique Montier-la-Celle à Saint-André-les-Vergers, chez votre médecin, votre coiffeur ou votre banque du centre-ville. Le trajet se fait à pied, en bus du réseau TCAT ou en taxi, selon la distance et votre forme du jour.",
    "aide-aux-courses":
      "Aux Halles de Troyes pour les produits frais, chez les commerçants de votre quartier ou dans les grandes surfaces de l'agglomération, à Saint-Parres-aux-Tertres ou à La Chapelle-Saint-Luc : nous allons là où vous avez vos habitudes. Et nous montons les sacs, même sans ascenseur.",
    "preparation-repas":
      "Avec les produits du marché des Halles, on cuisine volontiers local : une andouillette de Troyes, une potée champenoise, une tarte aux pommes, un morceau de chaource pour finir. Nous préparons ce que vous aimez, dans votre cuisine, à Troyes et dans les communes voisines.",
    "garde-de-nuit":
      "Nous assurons des présences de nuit à Troyes et dans l'agglomération : dans un appartement du centre comme dans un pavillon de Saint-Julien-les-Villas ou de La Rivière-de-Corps. La personne vous est présentée avant la première nuit, en présence de vos proches si vous le souhaitez.",
    "aide-menagere-repassage":
      "Escaliers raides d'une maison ancienne du centre, appartement en étage aux Chartreux, pavillon à Sainte-Savine : la personne qui vient chez vous s'adapte à votre logement. Elle revient le même jour, à la même heure.",
    "nettoyage-vitres":
      "Petits carreaux des maisons à pans de bois du Bouchon de Champagne, grandes fenêtres des immeubles du centre, baies vitrées et vérandas des pavillons de l'agglomération : nous intervenons à Troyes et dans les communes voisines, à la demande ou à chaque saison.",
    jardinage:
      "Saint-Julien-les-Villas, Rosières-près-Troyes, Bréviandes, Saint-Parres-aux-Tertres : autour de Troyes, beaucoup de maisons ont leur jardin, leur potager et leur haie. Nous y passons au fil des saisons : tailles de fin d'hiver, tontes du printemps à l'automne, feuilles à ramasser avant les premières gelées.",
    "portage-repas":
      "Nous livrons à Troyes et dans les communes voisines, de Sainte-Savine à Pont-Sainte-Marie. Si vous habitez un peu plus loin dans l'agglomération, dites-le-nous : nous vous indiquons ce qui est possible.",
    "transport-accompagne":
      "Un rendez-vous au centre hospitalier de Troyes, un train à prendre à la gare, des emplettes aux magasins d'usine de Pont-Sainte-Marie ou de Saint-Julien-les-Villas, un déjeuner en famille dans un village de l'Aube, une après-midi aux lacs de la forêt d'Orient : nous vous y conduisons et nous vous ramenons chez vous.",
    "repit-aidants":
      "Que vous habitiez Troyes, La Chapelle-Saint-Luc ou Saint-André-les-Vergers, nous venons à domicile pour quelques heures. Le temps d'un rendez-vous, d'un tour en ville ou d'une vraie pause. Votre proche reste chez lui, dans ses repères, avec quelqu'un qu'il connaît.",
  },
  faq: [
    {
      q: "Dans quelles communes intervenez-vous autour de Troyes ?",
      a: "À Troyes et dans les communes voisines : Sainte-Savine, Saint-André-les-Vergers, La Chapelle-Saint-Luc, Saint-Julien-les-Villas, Pont-Sainte-Marie, Les Noës-près-Troyes, Rosières-près-Troyes, Saint-Parres-aux-Tertres, Bréviandes, Saint-Germain, La Rivière-de-Corps et Creney-près-Troyes.",
    },
    {
      q: "J'habite un peu plus loin dans l'Aube. Est-ce possible ?",
      a: "Dites-nous où vous habitez. Selon la distance et le service demandé, nous vous disons franchement si nous pouvons venir, et nous gardons vos coordonnées si ce n'est pas encore le cas.",
    },
    {
      q: "Où ont lieu les rencontres à Troyes ?",
      a: "Là où vous le souhaitez : chez vous, dans un café du centre-ville, au marché des Halles, au parc des Moulins ou au musée. Nous venons vous chercher à votre porte.",
    },
    {
      q: "Je vis loin de Troyes et mes parents y habitent. Comment faire ?",
      a: "Faites la demande en ligne ou appelez-nous. Nous organisons tout sur place avec votre parent, qui donne son accord, et nous vous tenons informé avec son consentement.",
    },
  ],
};
