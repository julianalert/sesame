import type { Faq } from "./services";

/**
 * The companionship section (`/compagnie`). It answers the search people
 * actually make, "someone to keep my mother company in Troyes", before they
 * know there is a one-off formula and a weekly one. It presents both formulas
 * in full and is the parent of the activity pages.
 */
export const compagnie = {
  path: "/compagnie",
  name: "Compagnie",
  title: "Dame de compagnie à Troyes : visites et sorties accompagnées",
  description:
    "Dame ou homme de compagnie à Troyes pour personnes âgées, isolées ou en situation de handicap : visites à domicile, promenades, sorties. À la demande ou chaque semaine.",
  image: {
    src: "/images/hero-compagnie.jpg",
    alt: "Assis sur un banc au bord d'un canal, un homme âgé en casquette raconte une histoire à une femme qui l'écoute en riant.",
  },
  lead: "Quelqu'un qui vient, qui a le temps, et qui revient. Pour discuter, sortir, jouer, ou simplement ne pas rester seul.",
  intro: [
    "Une dame de compagnie, c'est une présence régulière et bienveillante : quelqu'un avec qui parler de tout et faire ce que l'on ne fait plus seul. Sésame propose cette compagnie à Troyes et dans les communes voisines, aux personnes âgées comme à toute personne isolée, convalescente ou en situation de handicap, avec des femmes et des hommes choisis pour leur écoute.",
    "Nos accompagnants ne sont ni des soignants, ni des auxiliaires de vie. Leur rôle tient en un mot : être là. Ils viennent pour vous, pas pour une tâche, et c'est vous qui décidez de ce que vous faites ensemble.",
    "À Troyes, cela peut être un café dans le Bouchon de Champagne, un tour au parc des Moulins, une matinée aux Halles, une partie de belote à la maison ou une exposition au musée d'Art moderne.",
  ],
  formulasTitle: "Deux formules, selon votre rythme",
  steps: [
    {
      title: "Vous prenez contact",
      text: "Par le formulaire ou par téléphone. Dites-nous ce que vous aimeriez refaire avec quelqu'un, et quand.",
    },
    {
      title: "Nous vous présentons votre accompagnant",
      text: "Une personne choisie pour vous, selon vos goûts, votre quartier et vos horaires.",
    },
    {
      title: "Vous vous retrouvez, une fois ou chaque semaine",
      text: "Chez vous ou dehors. Après une visite ponctuelle, vous pouvez garder la même personne pour des rencontres régulières.",
    },
  ],
  activitiesTitle: "Ce que l'on fait ensemble à Troyes",
  activitiesLead: "C'est vous qui choisissez le programme. Voici quelques idées. Dites-nous la vôtre.",
  faq: [
    {
      q: "Quelle différence entre une dame de compagnie et une auxiliaire de vie ?",
      a: "Une auxiliaire de vie aide aux gestes essentiels : toilette, habillage, repas. Une dame de compagnie partage du temps : discuter, sortir, jouer, sans autre but que le plaisir d'être ensemble. Sésame n'assure aucun soin. Pour un coup de main dans la maison, voyez notre aide à domicile.",
    },
    {
      q: "Qui sont les personnes qui tiennent compagnie ?",
      a: "Des femmes et des hommes choisis pour leur écoute et leur fiabilité. Nous vous présentons une personne selon vos goûts et vos horaires, et vous la retrouvez à chaque rencontre.",
    },
    {
      q: "Ma mère refuse l'idée d'être « aidée ». Comment lui en parler ?",
      a: "Présentez-le comme une rencontre, pas comme une aide : quelqu'un avec qui aller au marché ou jouer au Scrabble. La première rencontre ne l'engage à rien, et c'est elle qui décide de la suite.",
    },
    {
      q: "Faut-il s'engager dans la durée ?",
      a: "Non. Vous pouvez réserver une seule visite, ou choisir un rendez-vous régulier que vous arrêtez quand vous voulez.",
    },
  ] satisfies Faq[],
};
