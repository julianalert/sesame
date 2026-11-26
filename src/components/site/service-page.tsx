import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { Card, Container, SectionHeading } from "@/components/ui/primitives";
import { compagnie } from "@/content/compagnie";
import { getAudience } from "@/content/audiences";
import { afterTaxCredit, euros, taxCredit } from "@/content/home";
import { offerPath, offers } from "@/content/offers";
import { pillarOf, relatedServices, servicePath, type Service } from "@/content/services";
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
import { offerIcons } from "./icons";

export function serviceMeta(service: Service) {
  return { title: service.title, description: service.description, path: servicePath(service) };
}

/**
 * One service: `/aide-a-domicile/jardinage`, `/compagnie/promenades-sorties`.
 *
 * The page is for everyone: its heading names the service and Troyes, not a
 * public. The "for whom" block then speaks to older people and to people with
 * a disability, each with a link to the page written for them, so that the
 * searches made for a parent or for oneself still land here.
 */
export function ServicePage({ service }: { service: Service }) {
  const meta = serviceMeta(service);
  const concierge = pillarOf(service) === "aide-a-domicile";
  const conciergeOffer = offers.find((o) => o.category === "conciergerie")!;
  const parent = concierge
    ? { name: conciergeOffer.name, path: offerPath(conciergeOffer) }
    : { name: compagnie.name, path: compagnie.path };
  const crumbs: Crumb[] = [{ name: "Accueil", path: "/" }, parent, { name: service.name, path: meta.path }];
  const faq = [...service.faq, area.faq[0]];
  const within = offers.filter((offer) => service.categories.includes(offer.category));
  const related = relatedServices(service);
  const seniors = getAudience("personnes-agees");
  const handicap = getAudience("handicap");
  const cta = {
    label: concierge ? "Demander un devis gratuit" : "Prendre contact",
    href: startHref({ service: service.slug }),
  };

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(crumbs),
          serviceLd({
            name: meta.title,
            serviceType: service.name,
            category: parent.name,
            description: meta.description,
            path: meta.path,
            image: service.image.src,
          }),
          faqLd(faq),
        ]}
      />
      <Breadcrumbs crumbs={crumbs} />
      <PageHero
        eyebrow={`${parent.name} · ${area.around}`}
        title={meta.title}
        lead={service.short}
        cta={cta}
        secondary={{ label: concierge ? "Toute l'aide à domicile" : "Toute la compagnie", href: parent.path }}
        note={
          service.onRequest
            ? "Sur demande : parlons-en d'abord."
            : concierge
              ? "Devis gratuit, sans engagement."
              : `${euros(site.prices.hourly)} de l'heure, soit ${afterTaxCredit(site.prices.hourly)} après crédit d'impôt.`
        }
        image={service.image}
      />

      <section className="border-b border-border bg-surface">
        <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">
              {service.name} {area.at} : comment ça se passe
            </h2>
            <Prose className="mt-6" paragraphs={service.intro} />
            <h3 className="mt-10 text-2xl font-semibold text-navy">À Troyes et dans les communes voisines</h3>
            <Prose className="mt-4" paragraphs={[area.services[service.slug]]} />
          </div>
          <div className="space-y-6 self-start">
            <Card className="p-7">
              <h2 className="text-xl font-semibold text-navy">{service.includesTitle}</h2>
              <CheckList items={service.includes} className="mt-5 [&_li]:text-base" />
            </Card>
            {service.limits && <LimitsNote>{service.limits}</LimitsNote>}
          </div>
        </Container>
      </section>

      <section aria-labelledby="fits-title" className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <SectionHeading
            id="fits-title"
            eyebrow="Pour qui"
            title="Un service ouvert à tous, sans condition d'âge"
            lead={`Personnes âgées, personnes en situation de handicap, convalescents, familles et actifs : ${site.name} intervient chez tous ceux à qui un coup de main change le quotidien. Avec la même exigence : le temps pris, les habitudes respectées, la même personne qui revient.`}
          />
          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <Card className="relative p-7">
              <h3 className="text-xl font-semibold text-navy">{service.name} : pour les personnes âgées</h3>
              <p className="mt-3 text-base leading-relaxed text-navy">{service.seniors}</p>
              <p className="mt-4 text-base font-semibold text-primary">
                <Link href={seniors.path} className="inline-flex items-center gap-2 after:absolute after:inset-0 hover:underline">
                  L&apos;aide à domicile pour personnes âgées
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </p>
            </Card>
            <Card className="relative p-7">
              <h3 className="text-xl font-semibold text-navy">{service.name} : handicap et mobilité réduite</h3>
              <p className="mt-3 text-base leading-relaxed text-navy">
                Vous vous déplacez en fauteuil ou avec une canne, ou une maladie vous fatigue ? La personne qui vient
                s&apos;adapte à votre logement, à votre matériel et à votre façon de faire.
              </p>
              <p className="mt-4 text-base font-semibold text-primary">
                <Link href={handicap.path} className="inline-flex items-center gap-2 after:absolute after:inset-0 hover:underline">
                  L&apos;aide à domicile pour personnes handicapées
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </p>
            </Card>
            {service.fits && service.notFor && (
              <>
                <Card className="p-7">
                  <h3 className="text-xl font-semibold text-navy">C&apos;est fait pour vous si</h3>
                  <CheckList items={service.fits} className="mt-5 [&_li]:text-base" />
                </Card>
                <Card className="bg-muted p-7 shadow-none">
                  <h3 className="flex items-center gap-2 text-xl font-semibold text-navy">
                    <X className="size-5 text-muted-foreground" aria-hidden />
                    Ce que nous ne faisons pas
                  </h3>
                  <p className="mt-4 text-base leading-relaxed text-navy">{service.notFor}</p>
                  <p className="mt-3 text-base leading-relaxed text-muted-foreground">
                    Pour ces besoins, un professionnel du métier sera mieux placé que nous. Dites-le-nous, nous vous
                    répondrons franchement.
                  </p>
                </Card>
              </>
            )}
          </div>
        </Container>
      </section>

      <section aria-labelledby="formulas-title" className="border-b border-border bg-surface">
        <Container className="py-16 sm:py-20">
          <SectionHeading
            id="formulas-title"
            eyebrow="Dans quelle formule"
            title={within.length > 1 ? "Une fois, ou régulièrement" : `Un service d'aide à domicile ${site.name}`}
            lead={
              within.length > 1
                ? "Ce service se réserve à la demande, ou s'installe dans un rendez-vous régulier avec la même personne."
                : "Demandez ce service seul, ou associez-le à d'autres : un seul interlocuteur s'occupe de tout organiser."
            }
          />
          <ul className={`mt-8 grid gap-6 ${within.length > 2 ? "lg:grid-cols-3" : within.length > 1 ? "lg:grid-cols-2" : ""}`}>
            {within.map((offer) => {
              const OfferIcon = offerIcons[offer.slug];
              return (
                <li key={offer.slug}>
                  <Card className="group relative flex h-full flex-col bg-background p-7 shadow-none transition-colors hover:border-primary/40">
                    <span className="grid size-12 place-items-center rounded-lg bg-accent text-primary">
                      <OfferIcon className="size-6" aria-hidden />
                    </span>
                    <h3 className="mt-4 text-xl font-semibold text-navy">
                      <Link href={offerPath(offer)} className="after:absolute after:inset-0">
                        {offer.name} {area.at}
                      </Link>
                    </h3>
                    <p className="mt-2 flex-1 text-base leading-relaxed text-muted-foreground">{offer.short}</p>
                    <p className="mt-4 inline-flex items-center gap-2 text-base font-semibold text-primary group-hover:underline">
                      Voir l&apos;accompagnement
                      <ArrowRight className="size-4" aria-hidden />
                    </p>
                  </Card>
                </li>
              );
            })}
          </ul>
          <p className="mt-8 max-w-3xl text-base text-muted-foreground">{taxCredit.note}</p>
        </Container>
      </section>

      <section aria-labelledby="related-title" className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <SectionHeading
            id="related-title"
            eyebrow="À découvrir aussi"
            title={`D'autres services à domicile ${area.at}`}
          />
          <div className="mt-8">
            <ActivityCards services={related} hrefFor={servicePath} linkLabel="En savoir plus" />
          </div>
        </Container>
      </section>

      <AreaSection title={`${service.name} : où nous intervenons autour ${area.of}`} />
      <FaqSection id="questions" title={`${service.name} ${area.at} : vos questions`} items={faq} />
      <CtaBand
        title={`${site.name}, services à la personne ${area.at}. Parlons de ce qu'il vous faut.`}
        href={cta.href}
        label={cta.label}
      />
    </>
  );
}
