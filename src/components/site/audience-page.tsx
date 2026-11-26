import { Card, Container, SectionHeading } from "@/components/ui/primitives";
import type { Audience } from "@/content/audiences";
import { afterTaxCredit, euros, taxCredit } from "@/content/home";
import { offerPath, offers } from "@/content/offers";
import { getService, servicePath } from "@/content/services";
import { area } from "@/content/troyes";
import { startHref } from "@/lib/links";
import { breadcrumbLd, faqLd, JsonLd, serviceLd, type Crumb } from "@/lib/seo";
import { site } from "@/lib/site";
import {
  ActivityCards,
  AreaSection,
  Breadcrumbs,
  CheckList,
  CtaBand,
  FaqSection,
  LimitsNote,
  PageHero,
  Prose,
} from "./blocks";

export function audienceMeta(audience: Audience) {
  return { title: audience.title, description: audience.description, path: audience.path };
}

/**
 * The page of a public that people search for by name: older people, people
 * with a disability. It gathers the services that public asks for most, and
 * says plainly what Sésame does not do.
 */
export function AudiencePage({ audience }: { audience: Audience }) {
  const meta = audienceMeta(audience);
  const homeHelp = offers.find((o) => o.category === "conciergerie")!;
  const crumbs: Crumb[] = [
    { name: "Accueil", path: "/" },
    { name: homeHelp.name, path: offerPath(homeHelp) },
    { name: audience.name, path: meta.path },
  ];
  const { hourly } = site.prices;
  const faq = [
    {
      q: `Combien coûte une aide à domicile ${area.at} ?`,
      a: `L'aide à domicile fait l'objet d'un devis gratuit, selon le service et la fréquence. La compagnie coûte ${euros(hourly)} de l'heure, soit ${afterTaxCredit(hourly)} après crédit d'impôt. ${taxCredit.note}`,
    },
    ...audience.faq,
    area.faq[0],
  ];
  const services = audience.services.map((slug) => getService(slug)!);
  const cta = { label: "Demander un devis gratuit", href: startHref({ offre: homeHelp.slug }) };

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(crumbs),
          serviceLd({
            name: meta.title,
            serviceType: audience.serviceType,
            category: homeHelp.name,
            description: meta.description,
            path: meta.path,
            image: audience.image.src,
            audienceType: audience.audienceType,
          }),
          faqLd(faq),
        ]}
      />
      <Breadcrumbs crumbs={crumbs} />
      <PageHero
        eyebrow={`${homeHelp.name} · ${area.around}`}
        title={meta.title}
        lead={audience.lead}
        cta={cta}
        secondary={{ label: "Voir les services", href: "#services" }}
        note={`Devis gratuit, sans engagement. ${taxCredit.short}.`}
        image={audience.image}
      />

      <section className="border-b border-border bg-surface">
        <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">{audience.introTitle}</h2>
            <Prose className="mt-6" paragraphs={audience.intro} />
          </div>
          <div className="space-y-6 self-start">
            <Card className="p-7">
              <h2 className="text-xl font-semibold text-navy">{audience.situationsTitle}</h2>
              <CheckList items={audience.situations} className="mt-5 [&_li]:text-base" />
            </Card>
            <LimitsNote>{audience.limits}</LimitsNote>
          </div>
        </Container>
      </section>

      <section id="services" aria-labelledby="services-title" className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <SectionHeading
            id="services-title"
            eyebrow={`${homeHelp.name} ${area.at}`}
            title={audience.servicesTitle}
            lead={audience.servicesLead}
          />
          <div className="mt-10">
            <ActivityCards services={services} hrefFor={servicePath} linkLabel="En savoir plus" />
          </div>
          <p className="mt-8 max-w-3xl text-base text-muted-foreground">{taxCredit.note}</p>
        </Container>
      </section>

      <AreaSection title={`${audience.serviceType} : où nous intervenons autour ${area.of}`} />
      <FaqSection id="questions" title={`${audience.serviceType} ${area.at} : vos questions`} items={faq} />
      <CtaBand title="Dites-nous ce qui vous soulagerait." href={cta.href} label={cta.label} />
    </>
  );
}
