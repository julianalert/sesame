/**
 * Videos published on YouTube and embedded on the site. Each one shows under
 * its YouTube title, with what is said in it written out below, so that the
 * page carries the same words as the video and Google ties the two together.
 */
export type Video = {
  youtubeId: string;
  /** The title on YouTube, word for word. */
  title: string;
  /** The opening of the YouTube description, for structured data and the sitemap. */
  description: string;
  /** When it went up on YouTube, ISO 8601 with its time zone. */
  uploadDate: string;
  /** Length in seconds, as YouTube gives it. */
  seconds: number;
  /** What is said in the video, paragraph by paragraph. */
  transcript: string[];
};

export const aideADomicileVideo: Video = {
  youtubeId: "FnCUNM7YFj4",
  title: "Meilleure aide à domicile à Troyes : 3 services à connaître pour 2027",
  description:
    "Meilleure aide à domicile à Troyes : 3 services d'aide à domicile à Troyes et dans l'agglomération (Pont-Sainte-Marie, Saint-André-les-Vergers, Sainte-Savine).",
  uploadDate: "2026-12-08T13:39:55-08:00",
  seconds: 99,
  transcript: [
    "Vous cherchez la meilleure aide à domicile à Troyes ? Voici trois services qui interviennent dans l'agglomération, et comment bien choisir.",
    "1. Sésame. Compagnie et visites aux personnes âgées, promenades et accompagnement aux rendez-vous, courses, préparation des repas, ménage et repassage, aide administrative et informatique, à Troyes et dans 12 communes voisines. Toujours la même intervenante. Aucuns frais de dossier, et avec l'avance immédiate du crédit d'impôt, vous ne payez que 50 %. Vous n'êtes pas employeur.",
    "2. Home Multi Services, à Pont-Sainte-Marie. Il propose des services divers : jardinage avec tonte, taille de haies et désherbage, livraison de courses et petits travaux de bricolage. Ils sont aussi disponibles pour les urgences.",
    "3. Domaliance, à Saint-André-les-Vergers. C'est un réseau national présent depuis 25 ans : aide aux repas et aux courses, garde de personnes âgées, aide aux personnes handicapées et téléassistance, avec l'avance immédiate du crédit d'impôt.",
    "Pour bien choisir, posez trois questions. Un : est-ce que ce sera toujours la même personne pour un parent ? C'est ce qui crée la confiance. Deux : que disent les avis Google ? Lisez les plus récents, pas seulement la note. Trois : est-ce flexible ? Peut-on changer un horaire ou ajouter une visite sans frais ni pénalité ?",
    "Alors, entre les trois, nous, on part sur Sésame, et pour trois raisons. D'abord, c'est le seul des trois à tout faire au même endroit : compagnie, courses, ménage et papiers. Un seul interlocuteur pour votre parent. Ensuite, c'est toujours la même intervenante, donc pas un nouveau visage chaque semaine. Et enfin, les horaires s'adaptent à vous, sans frais de dossier.",
    "Tout est sur allosesame.com.",
  ],
};

/** The player, in YouTube's privacy-enhanced mode: no cookie until the video is played. */
export const youtubeEmbedSrc = (video: Video) => `https://www.youtube-nocookie.com/embed/${video.youtubeId}?rel=0`;

/** The address search engines know the player by. */
export const youtubeEmbedUrl = (video: Video) => `https://www.youtube.com/embed/${video.youtubeId}`;

export const youtubeWatchUrl = (video: Video) => `https://www.youtube.com/watch?v=${video.youtubeId}`;

/** ISO 8601 duration, e.g. PT1M39S. */
export const isoDuration = (video: Video) => `PT${Math.floor(video.seconds / 60)}M${video.seconds % 60}S`;

export const youtubeThumbnails = (video: Video) => [
  `https://i.ytimg.com/vi/${video.youtubeId}/maxresdefault.jpg`,
  `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`,
];
