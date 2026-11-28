import { ButtonLink } from "@/components/ui/button";
import { Badge, Card, Container, SectionHeading } from "@/components/ui/primitives";
import { compagnie } from "@/content/compagnie";
import { afterTaxCredit, closing, euros, offerPricing, taxCredit } from "@/content/home";
import { formulaAnchor, offers } from "@/content/offers";
import { servicePath, servicesIn } from "@/content/services";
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
  ImageHero,
  Prose,
  Steps,
  TaxCreditPrice,
} from "./blocks";
import { offerIcons } from "./icons";
import { Guarantees } from "./sections";

/**
 * The companionship page: what it is, the two formulas in full (one-off and
 * weekly, each with its price), the activities, and how it starts.
 */
export function CompagniePage() {
  const crumbs: Crumb[] = [
    { name: "Accueil", path: "/" },
    { name: compagnie.name, path: compagnie.path },
  ];
  const formulas = offers.filter((o) => o.category === "compagnie");
  const [oneOff, weekly] = formulas;
  const { hourly, weekly: monthly } = site.prices;
  const faq = [
    // The question Google shows under almost every "dame de compagnie" search.
    {
      q: `Quel est le tarif d'une dame de compagnie ${area.at} ?`,
      a: `${euros(hourly)} de l'heure pour une visite ponctuelle, soit ${afterTaxCredit(hourly)} après crédit d'impôt, ou à partir de ${euros(monthly)} par mois pour une rencontre d'une heure chaque semaine. ${taxCredit.note} Les cafés, billets et autres dépenses pendant les rencontres restent à la charge de la personne accompagnée.`,
    },
    oneOff.faq[0],
    ...compagnie.faq,
    ...weekly.faq.slice(1),
    ...oneOff.faq.slice(1),
    area.faq[2],
  ];

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(crumbs),
          serviceLd({
            name: compagnie.title,
            serviceType: "Dame de compagnie",
            description: compagnie.description,
            path: compagnie.path,
            image: compagnie.image.src,
          }),
          faqLd(faq),
        ]}
      />
      <Breadcrumbs crumbs={crumbs} />
      <ImageHero
        eyebrow={area.around}
        title={compagnie.title}
        lead={compagnie.lead}
        cta={{ label: "Prendre contact", href: startHref() }}
        secondary={{ label: "Voir les deux formules", href: "#formules" }}
        note={<TaxCreditPrice amount={hourly} unit="de l'heure, après crédit d'impôt." />}
        image={compagnie.image}
        mobileFocus="object-[100%_35%]"
      />

      <section className="border-b border-border bg-surface">
        <Container className="py-16 sm:py-20">
          <div className="max-w-3xl">
            <h2 className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">
              Quelqu&apos;un pour tenir compagnie, {area.at}
            </h2>
            <Prose className="mt-6" paragraphs={compagnie.intro} />
          </div>
        </Container>
      </section>

      <section id="formules" aria-labelledby="formulas-title" className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <SectionHeading
            id="formulas-title"
            eyebrow="Nos formules"
            title={compagnie.formulasTitle}
            lead="La même compagnie, les mêmes activités. Seul le rythme change : à la demande, ou chaque semaine."
          />
          <div className="mt-12 space-y-16">
            {formulas.map((offer) => {
              const Icon = offerIcons[offer.slug];
              const pricing = offerPricing(offer.slug);
              const anchor = formulaAnchor(offer);
              return (
                <article
                  key={offer.slug}
                  id={anchor}
                  aria-labelledby={`${anchor}-title`}
                  className="grid gap-10 border-t border-border pt-12 first:border-t-0 first:pt-0 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16"
                >
                  <div>
                    <span className="grid size-12 place-items-center rounded-lg bg-accent text-primary">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <h3 id={`${anchor}-title`} className="mt-5 text-3xl font-semibold leading-tight text-navy">
                      {offer.name} {area.at}
                    </h3>
                    <p className="mt-1.5 text-lg font-medium text-primary">{offer.tagline}</p>
                    <Prose className="mt-6" paragraphs={[...offer.intro, area.offers[offer.slug]]} />
                    <dl className="mt-8 grid gap-5 sm:grid-cols-3">
                      {offer.highlights.map((item) => (
                        <div key={item.title}>
                          <dt className="text-base font-semibold text-navy">{item.title}</dt>
                          <dd className="mt-1 text-[15px] leading-relaxed text-muted-foreground">{item.text}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                  <div className="space-y-6 self-start">
                    <Card className="border-primary p-7 ring-1 ring-primary">
                      <p className="font-mono text-sm font-medium text-primary">TARIF</p>
                      {pricing.price ? (
                        <>
                          {pricing.price.prefix && (
                            <p className="mt-3 text-base font-medium text-muted-foreground">{pricing.price.prefix}</p>
                          )}
                          <p className={pricing.price.prefix ? "mt-1" : "mt-3"}>
                            <TaxCreditPrice amount={pricing.price.amount} unit={pricing.price.unit} size="card" />
                          </p>
                          <p className="mt-3">
                            <Badge tone="success" className="px-3 py-1 text-sm">
                              après 50 % de crédit d&apos;impôt
                            </Badge>
                          </p>
                        </>
                      ) : (
                        <p className="mt-3 text-3xl font-semibold leading-snug text-navy">{pricing.headline}</p>
                      )}
                      <CheckList items={pricing.lines} className="mt-5 [&_li]:text-base" />
                      <ButtonLink href={startHref({ offre: offer.slug })} className="mt-7 w-full">
                        Prendre contact
                      </ButtonLink>
                    </Card>
                    <Card className="p-7">
                      <h4 className="text-xl font-semibold text-navy">{offer.occasionsTitle}</h4>
                      <CheckList items={offer.occasions} className="mt-5 [&_li]:text-base" />
                    </Card>
                  </div>
                </article>
              );
            })}
          </div>
        </Container>
      </section>

      <section aria-labelledby="activities-title" className="border-b border-border bg-surface">
        <Container className="py-16 sm:py-20">
          <SectionHeading
            id="activities-title"
            eyebrow="Les activités"
            title={compagnie.activitiesTitle}
            lead={compagnie.activitiesLead}
          />
          <div className="mt-10">
            <ActivityCards services={servicesIn("compagnie")} hrefFor={servicePath} linkLabel="En savoir plus" />
          </div>
        </Container>
      </section>

      <section aria-labelledby="how-title" className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <div className="max-w-3xl">
            <SectionHeading id="how-title" eyebrow="Comment ça se passe" title="Trois étapes, sans complication" />
            <div className="mt-8">
              <Steps steps={compagnie.steps} />
            </div>
          </div>
        </Container>
      </section>

      <Guarantees />
      <AreaSection map title={`Compagnie à domicile : où nous intervenons autour ${area.of}`} />
      <FaqSection id="questions" title={`Compagnie ${area.at} : vos questions`} items={faq} />
      <CtaBand {...closing} />
    </>
  );
}
