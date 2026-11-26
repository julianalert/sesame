import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/site/legal-page";
import { pageMetadata } from "@/lib/seo";
import { routes, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Mentions légales",
  description: `Éditeur, directeur de la publication et hébergeur du site ${site.domain}.`,
  path: routes.legal,
});

/** Filled in from the environment. An empty value is shown as missing rather than invented. */
const or = (value: string) => value || "à compléter";

const address = site.address.street
  ? `${site.address.street}, ${site.address.postalCode} ${site.address.city}`
  : "";

const sections: LegalSection[] = [
  {
    title: "Éditeur du site",
    text: `Le site ${site.domain} est édité par ${or(site.legal.company)}. Siège social : ${or(address)}. SIRET : ${or(site.legal.siret)}. Organisme de services à la personne déclaré sous le numéro ${or(site.sap.number)}.`,
  },
  {
    title: "Directeur de la publication",
    text: or(site.legal.director),
  },
  {
    title: "Hébergement",
    text: site.legal.host,
  },
  {
    title: "Nature du service",
    text: `${site.name} propose des services à la personne : aide à domicile et compagnie, pour tous les publics. ${site.name} n'est pas un service de soins : aucune prestation médicale ou paramédicale n'est proposée.`,
  },
  {
    title: "Propriété intellectuelle",
    text: "Les textes, images et éléments graphiques de ce site ne peuvent être reproduits sans autorisation.",
  },
];

export default function LegalNoticePage() {
  return <LegalPage title="Mentions légales" sections={sections} />;
}
