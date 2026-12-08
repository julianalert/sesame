import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";
import { pageMetadata } from "@/lib/seo";
import { routes, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Politique de confidentialité",
  description: `Quelles données personnelles ${site.name} collecte, pourquoi, pendant combien de temps, et comment exercer vos droits.`,
  path: routes.privacy,
});

const responsible = site.legal.company || site.name;

const sections: LegalSection[] = [
  {
    title: "Qui est responsable",
    text: `${responsible} est responsable des données personnelles collectées sur le site ${site.domain}.`,
  },
  {
    title: "Les données collectées",
    text: "Les informations que vous nous donnez dans le questionnaire et l'espace client : nom, téléphone, e-mail, ville de résidence, services souhaités et, lorsque la demande concerne une autre personne, le prénom de cette personne. Nous ne demandons aucune information médicale.",
  },
  {
    title: "À quoi elles servent",
    text: "À répondre à votre demande, organiser les rencontres et les interventions, et gérer votre formule. Nous ne vendons pas vos données et ne les transmettons à aucun annonceur.",
  },
  {
    title: "Sur quelle base",
    text: "Votre consentement lorsque vous nous envoyez une demande, puis l'exécution du contrat qui nous lie lorsque vous devenez client.",
  },
  {
    title: "Pendant combien de temps",
    text: "Tant que dure votre relation avec nous, puis pendant la durée exigée par la loi. Si votre demande reste sans suite, nous supprimons vos données sur simple demande et, à défaut, au plus tard trois ans après notre dernier contact.",
  },
  {
    title: "Vos droits",
    text: "Vous pouvez demander à consulter, corriger ou supprimer vos données, ou vous opposer à leur utilisation, en nous contactant aux coordonnées indiquées sur cette page. Vous pouvez aussi déposer une réclamation auprès de la CNIL (cnil.fr).",
  },
  {
    title: "Cookies, publicité et mesure d'audience",
    text: "Nous utilisons le cookie nécessaire pour maintenir votre connexion à l'espace client. Nous faisons aussi de la publicité sur Google. Pour savoir si nos annonces amènent des demandes, le site charge la balise Google Ads : elle dépose des cookies sur votre appareil, qui retiennent notamment le clic sur une annonce, et Google est informé lorsqu'une demande est envoyée ou qu'un numéro de téléphone est cliqué. Google reçoit alors les informations techniques de votre navigateur, dont votre adresse IP et la page consultée. Nous ne lui transmettons ni votre nom, ni votre téléphone, ni votre e-mail, ni le contenu de votre demande. Vous pouvez bloquer ces cookies dans les réglages de votre navigateur. La page Aide à domicile affiche aussi une vidéo hébergée sur YouTube, en mode de confidentialité renforcée : le lecteur est chargé depuis les serveurs de Google, qui reçoivent les mêmes informations techniques, et YouTube ne dépose de cookies que si vous lancez la vidéo. Par ailleurs, nous comptons les visites nous-mêmes, sans cookie et sans service tiers : les pages consultées, le site d'où vous venez et les étapes du formulaire de contact que vous avez atteintes. Votre adresse IP sert uniquement à calculer un identifiant anonyme qui change chaque jour ; elle n'est pas conservée, et rien ne permet de vous reconnaître d'un jour à l'autre. Ces chiffres sont supprimés au bout de 25 mois.",
  },
];

export default function PrivacyPage() {
  return <LegalPage title="Politique de confidentialité" sections={sections} />;
}
