import Link from "next/link";
import { Check } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Card, Container, SectionHeading } from "@/components/ui/primitives";
import { compagnie } from "@/content/compagnie";
import { offerPricing, taxCredit } from "@/content/home";
import { offerPath, offers, type Offer } from "@/content/offers";
import { servicePath, servicesIn } from "@/content/services";
import { area } from "@/content/troyes";
import { startHref } from "@/lib/links";
import { breadcrumbLd, faqLd, JsonLd, serviceLd, videoLd, type Crumb } from "@/lib/seo";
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
  VideoSection,
} from "./blocks";
import { sectionIds } from "./header";
import { offerIcons } from "./icons";
import { Audiences, Guarantees } from "./sections";

export function offerMeta(offer: Offer) {
  return { title: offer.title, description: offer.description, path: offerPath(offer) };
}

/** The page of an offer that has one of its own: today, `/aide-a-domicile`. */
export function OfferPage({ offer }: { offer: Offer }) {
  const meta = offerMeta(offer);
  const concierge = offer.category === "conciergerie";
  const crumbs: Crumb[] = [
    { name: "Accueil", path: "/" },
    ...(concierge ? [] : [{ name: compagnie.name, path: compagnie.path }]),
    { name: offer.name, path: meta.path },
  ];
  const faq = [...offer.faq, area.faq[0]];
  const pricing = offerPricing(offer.slug);
  const others = offers.filter((o) => o.slug !== offer.slug);
  const cta = {
    label: concierge ? "Demander un devis gratuit" : "Prendre contact",
    href: startHref({ offre: offer.slug }),
  };

  return (
    <>
      <JsonLd
        data={[
          breadcrumbLd(crumbs),
          serviceLd({
            name: meta.title,
            serviceType: concierge ? "Aide à domicile" : "Compagnie à domicile",
            description: meta.description,
            path: meta.path,
            image: offer.image.src,
          }),
          faqLd(faq),
          ...(offer.video ? [videoLd(offer.video)] : []),
        ]}
      />
      <Breadcrumbs crumbs={crumbs} />
      <ImageHero
        eyebrow={area.around}
        title={meta.title}
        lead={offer.short}
        cta={cta}
        secondary={{ label: "Voir les tarifs", href: "#tarif" }}
        note={concierge ? `Devis gratuit, sans engagement. ${taxCredit.short}.` : "Sans engagement."}
        image={offer.image}
        focus="object-[70%_8%]"
        mobileFocus="object-[100%_30%]"
      />

      <section className="border-b border-border bg-surface">
        <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-16">
          <div>
            <h2 className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">{offer.tagline}</h2>
            <Prose className="mt-6" paragraphs={[...offer.intro, area.offers[offer.slug]]} />
          </div>
          <Card className="self-start p-7">
            <h2 className="text-xl font-semibold text-navy">{offer.occasionsTitle}</h2>
            <CheckList items={offer.occasions} className="mt-5 [&_li]:text-base" />
          </Card>
        </Container>
      </section>

      <section className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <ul className="grid gap-6 lg:grid-cols-3">
            {offer.highlights.map((item) => (
              <li key={item.title}>
                <Card className="h-full p-7">
                  <Check className="size-7 text-success" aria-hidden />
                  <h3 className="mt-4 text-xl font-semibold text-navy">{item.title}</h3>
                  <p className="mt-2 text-base leading-relaxed text-muted-foreground">{item.text}</p>
                </Card>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="services-title" className="border-b border-border bg-surface">
        <Container className="py-16 sm:py-20">
          <SectionHeading
            id="services-title"
            eyebrow={offer.name}
            title={`${offer.servicesTitle} ${area.at}`}
            lead={offer.servicesLead}
          />
          <div className="mt-10">
            <ActivityCards services={servicesIn(offer.category)} hrefFor={servicePath} linkLabel="En savoir plus" />
          </div>
          {concierge && (
            <p className="mt-6 max-w-3xl text-base text-muted-foreground">
              {site.name} est un service à la personne non médical : nous n&apos;assurons ni soins, ni toilette, ni
              aide au lever et au coucher, ni prise de médicaments. {taxCredit.note}
            </p>
          )}
        </Container>
      </section>

      {concierge && <Audiences />}

      <section id="tarif" aria-labelledby="how-title" className="border-b border-border">
        <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <SectionHeading id="how-title" eyebrow="Comment ça se passe" title="Trois étapes, sans complication" />
            <div className="mt-8">
              <Steps steps={offer.steps} vars={{ minutes: String(site.encounterMinutes) }} />
            </div>
          </div>
          <Card className="self-start border-primary p-7 ring-1 ring-primary">
            <p className="font-mono text-sm font-medium text-primary">TARIF</p>
            {pricing.price ? (
              <h2 className="mt-3">
                {pricing.price.prefix && (
                  <span className="mb-1 block text-base font-medium text-muted-foreground">{pricing.price.prefix}</span>
                )}
                <TaxCreditPrice amount={pricing.price.amount} unit={`${pricing.price.unit}, après crédit d'impôt`} size="card" />
              </h2>
            ) : (
              <h2 className="mt-3 text-2xl font-semibold leading-snug text-navy">{pricing.headline}</h2>
            )}
            <CheckList items={pricing.lines} className="mt-5 [&_li]:text-base" />
            <ButtonLink href={cta.href} className="mt-7 w-full">
              {cta.label}
            </ButtonLink>
            <p className="mt-4 text-center text-[15px] text-muted-foreground">
              <Link href={`/#${sectionIds.pricing}`} className="underline underline-offset-4 hover:text-navy">
                Comparer les trois accompagnements
              </Link>
            </p>
          </Card>
        </Container>
      </section>

      <Guarantees />
      <AreaSection map title={`${offer.name} : où nous intervenons autour ${area.of}`} />

      <section aria-labelledby="others-title" className="border-b border-border">
        <Container className="py-16 sm:py-20">
          <SectionHeading id="others-title" eyebrow="À découvrir aussi" title={`Nos autres accompagnements ${area.at}`} />
          <ul className="mt-8 grid gap-6 lg:grid-cols-2">
            {others.map((other) => {
              const Icon = offerIcons[other.slug];
              return (
                <li key={other.slug}>
                  <Card className="group relative flex h-full gap-5 p-7 transition-colors hover:border-primary/40">
                    <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                      <Icon className="size-6" aria-hidden />
                    </span>
                    <div>
                      <h3 className="text-xl font-semibold text-navy">
                        <Link href={offerPath(other)} className="after:absolute after:inset-0">
                          {other.name}
                        </Link>
                      </h3>
                      <p className="mt-2 text-base leading-relaxed text-muted-foreground">{other.short}</p>
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <FaqSection id="questions" title={`${offer.name} ${area.at} : vos questions`} items={faq} />
      {offer.video && <VideoSection video={offer.video} className="bg-surface" />}
      <CtaBand
        title={concierge ? "Dites-nous ce qui vous soulagerait." : "Qu'aimeriez-vous refaire avec quelqu'un ?"}
        href={cta.href}
        label={cta.label}
      />
    </>
  );
}
