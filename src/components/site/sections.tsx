import Image from "next/image";
import Link from "next/link";
import {
  Accessibility,
  Armchair,
  ArrowRight,
  BadgePercent,
  Bandage,
  CalendarCheck,
  CalendarClock,
  Check,
  Clock3,
  Coffee,
  Gift,
  HandHeart,
  HeartHandshake,
  House,
  MapPin,
  PhoneCall,
  ReceiptText,
  TrainFront,
  UserRoundCheck,
  X,
  type LucideIcon,
} from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Badge, Card, Container, Eyebrow, SectionHeading } from "@/components/ui/primitives";
import { publics } from "@/content/audiences";
import { compagnie } from "@/content/compagnie";
import { euros, taxCredit } from "@/content/home";
import { offerPath, offers, type OfferSlug } from "@/content/offers";
import { getService, servicePath, servicesIn, type ServiceSlug } from "@/content/services";
import { area } from "@/content/troyes";
import { cn } from "@/lib/cn";
import { startHref } from "@/lib/links";
import { routes, site } from "@/lib/site";
import { AreaMap } from "./area-map";
import { ActivityCards, ImageHero, Prose, ServiceCards, Steps, TaxCreditPrice } from "./blocks";
import { sectionIds } from "./header";
import { offerIcons } from "./icons";

const where = area.at;

export function Hero() {
  return (
    <ImageHero
      eyebrow={area.around}
      title={`Services à la personne ${where}`}
      lead="Le ménage, les courses, les repas, le jardin, un trajet. Et du temps partagé, quand on en a envie. Pour les personnes âgées, les personnes en situation de handicap et tous ceux à qui un coup de main change le quotidien."
      cta={{ label: "Prendre contact", href: routes.start }}
      secondary={{ label: "Découvrir nos services", href: `#${sectionIds.offers}` }}
      note={`${taxCredit.short}. Devis gratuit, sans engagement.`}
      image={{
        src: "/images/hero.jpg",
        alt: "Sur le pas de sa porte, dans une rue ensoleillée, une femme accueille en riant l'aide à domicile qui arrive, un sac sur l'épaule.",
      }}
    />
  );
}

export function TrustRow() {
  const items = [
    {
      icon: UserRoundCheck,
      title: "La même personne à chaque visite",
      text: "Un visage familier, devant chez vous.",
    },
    {
      icon: MapPin,
      title: area.around,
      text: "Chez vous, au café, au marché ou au parc.",
    },
    {
      icon: BadgePercent,
      title: taxCredit.short,
      text: "Sésame est déclaré services à la personne.",
    },
  ];
  return (
    <section className="border-b border-border bg-surface">
      <Container className="grid gap-5 py-6 md:grid-cols-3 md:items-center">
        {items.map((item, i) => (
          <div
            key={item.title}
            className={cn("flex items-center gap-3.5", i > 0 && "md:border-l md:border-border md:pl-6")}
          >
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-primary">
              <item.icon className="size-5" aria-hidden />
            </span>
            <div>
              <p className="text-base font-semibold text-navy">{item.title}</p>
              <p className="text-[15px] text-muted-foreground">{item.text}</p>
            </div>
          </div>
        ))}
      </Container>
    </section>
  );
}

/**
 * What brings people to us, in their words: nobody looks for "services à la
 * personne", they look for a way out of a situation that weighs on them.
 */
export function Needs() {
  const carers = getService("repit-aidants");
  const situations = [
    {
      icon: Coffee,
      title: "Votre mère vit seule, et les journées sont longues",
      text: "Une visite chaque semaine, un café en ville, une sortie au marché : quelqu'un qu'elle attend, et qui revient.",
      link: { label: "La compagnie", href: compagnie.path },
    },
    {
      icon: TrainFront,
      title: "Vous habitez loin et vous ne pouvez pas passer plus souvent",
      text: "Nous sommes sur place. Vous faites la demande, nous organisons tout avec votre proche, et vous savez comment ça se passe.",
      link: { label: "Prendre contact pour un proche", href: startHref({ who: "family" }) },
    },
    {
      icon: House,
      title: "La maison et le jardin deviennent lourds à tenir",
      text: "Ménage, repassage, courses, repas, jardin : vous gardez ce que vous aimez faire, nous prenons le reste.",
      link: { label: "L'aide à domicile", href: offerPath(offers[2]) },
    },
    {
      icon: HandHeart,
      title: "Vous aidez un proche, et vous avez besoin de souffler",
      text: "Nous prenons le relais quelques heures, chez lui. Vous partez l'esprit tranquille, et vous revenez reposé.",
      link: carers ? { label: "Le répit des aidants", href: servicePath(carers) } : { label: "Prendre contact", href: routes.start },
    },
  ];
  return (
    <section aria-labelledby="needs-title" className="border-b border-border bg-surface">
      <Container className="py-16 sm:py-20">
        <SectionHeading
          id="needs-title"
          eyebrow="Ce qui vous amène"
          title="Vous n'avez pas à tout porter seul"
          lead="On nous appelle rarement pour « des services à la personne ». On nous appelle parce qu'une situation pèse. Peut-être l'une de celles-ci."
        />
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {situations.map((item) => (
            <li key={item.title}>
              <Card className="group relative flex h-full flex-col bg-background p-7 shadow-none transition-colors hover:border-primary/40">
                <span className="grid size-12 place-items-center rounded-lg bg-accent text-primary">
                  <item.icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-xl font-semibold leading-snug text-navy">{item.title}</h3>
                <p className="mt-2 flex-1 text-base leading-relaxed text-muted-foreground">{item.text}</p>
                <p className="mt-4 text-base font-semibold text-primary">
                  <Link href={item.link.href} className="inline-flex items-center gap-2 after:absolute after:inset-0 group-hover:underline">
                    {item.link.label}
                    <ArrowRight className="size-4" aria-hidden />
                  </Link>
                </p>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/**
 * Our commitments, each set against what people most often reproach home-help
 * services with. No company is named, and nothing here is a quotation.
 */
export function Guarantees() {
  const items = [
    {
      icon: UserRoundCheck,
      complaint: "Un visage différent à chaque passage, et tout à réexpliquer.",
      title: "La même personne à chaque visite",
      text: "Elle connaît vos habitudes, votre maison, et la façon dont vous aimez que les choses soient faites.",
    },
    {
      icon: CalendarClock,
      complaint: "Un planning qui change sans que personne ne prévienne.",
      title: "Un planning tenu, et un appel au moindre changement",
      text: "Le jour et l'heure se décident avec vous. Si un imprévu nous oblige à les modifier, nous vous prévenons à l'avance et nous vous proposons une autre date.",
    },
    {
      icon: ReceiptText,
      complaint: "Des frais et des pénalités que l'on découvre sur la facture.",
      title: "Zéro frais caché",
      text: "Ni frais de dossier, ni frais d'inscription. Le prix est affiché avant et après crédit d'impôt, et l'aide à domicile commence toujours par un devis.",
    },
    {
      icon: PhoneCall,
      complaint: "Une agence difficile à joindre dès qu'il y a un imprévu.",
      title: `Un seul interlocuteur, ${where}`,
      text: "Vous savez qui appeler. Il connaît votre situation, il vous répond, et il s'occupe du reste.",
    },
  ];
  return (
    <section aria-labelledby="guarantees-title" className="border-b border-border bg-secondary">
      <Container className="py-16 sm:py-20">
        <SectionHeading
          id="guarantees-title"
          eyebrow="Nos engagements"
          title="Ce qui se passe mal ailleurs, et ce que nous faisons à la place"
          lead="Confier sa maison ou un parent, c'est d'abord une affaire de confiance. Voici les reproches qui reviennent le plus souvent à propos de l'aide à domicile, et ce à quoi nous nous engageons."
        />
        <ul className="mt-10 grid gap-6 md:grid-cols-2">
          {items.map((item) => (
            <li key={item.title}>
              <Card className="flex h-full flex-col p-7">
                <p className="flex gap-3 text-base text-muted-foreground">
                  <X className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
                  <span>
                    <span className="sr-only">Ce qu&apos;on reproche souvent : </span>
                    {item.complaint}
                  </span>
                </p>
                <div className="mt-5 flex gap-4 border-t border-border pt-5">
                  <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                    <item.icon className="size-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold leading-snug text-navy">{item.title}</h3>
                    <p className="mt-2 text-base leading-relaxed text-muted-foreground">{item.text}</p>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/** The photo of each offer card: the one of the service that pictures it best. */
const offerPhotos: Record<OfferSlug, ServiceSlug> = {
  "compagnie-ponctuelle": "sorties-culturelles",
  "compagnie-hebdomadaire": "conversation-lecture",
  "aide-a-domicile": "aide-menagere-repassage",
};

/** The three offers. */
export function OfferCards() {
  return (
    <ul className="grid gap-6 lg:grid-cols-3">
      {offers.map((offer) => {
        const Icon = offerIcons[offer.slug];
        const photo = getService(offerPhotos[offer.slug])?.image ?? offer.image;
        return (
          <li key={offer.slug}>
            <Card className="group relative flex h-full flex-col overflow-hidden transition-colors hover:border-primary/40">
              <div className="relative aspect-[3/2] overflow-hidden">
                <Image
                  src={photo.src}
                  alt={photo.alt}
                  fill
                  sizes="(min-width: 1024px) 400px, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="relative flex flex-1 flex-col p-7 pt-0">
                <span className="-mt-6 grid size-12 place-items-center rounded-lg bg-accent text-primary ring-4 ring-surface">
                  <Icon className="size-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-2xl font-semibold leading-snug text-navy">
                  <Link href={offerPath(offer)} className="after:absolute after:inset-0">
                    {offer.name}
                    <span className="sr-only"> {where}</span>
                  </Link>
                </h3>
                <p className="mt-1 text-base font-medium text-primary">{offer.tagline}</p>
                <p className="mt-4 flex-1 text-base leading-relaxed text-muted-foreground">{offer.short}</p>
                <p className="mt-5 inline-flex items-center gap-2 text-base font-semibold text-primary group-hover:underline">
                  En savoir plus
                  <ArrowRight className="size-4" aria-hidden />
                </p>
              </div>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

export function Offers() {
  return (
    <section id={sectionIds.offers} aria-labelledby="offers-title" className="border-b border-border">
      <Container className="py-16 sm:py-20">
        <SectionHeading
          id="offers-title"
          eyebrow={`Nos services ${where}`}
          title="De l'aide quand il faut, de la compagnie quand vous voulez"
          lead="Alléger le quotidien d'un côté, partager du temps de l'autre. À tout âge, et quelle que soit votre situation."
        />
        <div className="mt-10">
          <OfferCards />
        </div>
      </Container>
    </section>
  );
}

const publicIcons: Record<string, LucideIcon> = {
  "personnes-agees": Armchair,
  handicap: Accessibility,
  convalescence: Bandage,
  actifs: Clock3,
};

/** Who the services are for: everyone. Two publics have a page of their own. */
export function Audiences() {
  return (
    <section aria-labelledby="audiences-title" className="border-b border-border bg-surface">
      <Container className="py-16 sm:py-20">
        <SectionHeading
          id="audiences-title"
          eyebrow="Pour qui"
          title={`Des services à la personne pour tous, ${where}`}
          lead="Il n'y a ni condition d'âge, ni dossier à monter. Vous avez besoin d'un coup de main : c'est une raison suffisante."
        />
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {publics.map((item) => {
            const Icon = publicIcons[item.key];
            return (
              <li key={item.key}>
                <Card
                  className={cn(
                    "group relative flex h-full flex-col bg-background p-7 shadow-none",
                    item.href && "transition-colors hover:border-primary/40",
                  )}
                >
                  <span className="grid size-12 place-items-center rounded-lg bg-accent text-primary">
                    <Icon className="size-6" aria-hidden />
                  </span>
                  <h3 className="mt-4 text-xl font-semibold text-navy">
                    {item.href ? (
                      <Link href={item.href} className="after:absolute after:inset-0">
                        {item.title}
                      </Link>
                    ) : (
                      item.title
                    )}
                  </h3>
                  <p className="mt-2 flex-1 text-base leading-relaxed text-muted-foreground">{item.text}</p>
                  {item.href && (
                    <p className="mt-4 inline-flex items-center gap-2 text-base font-semibold text-primary group-hover:underline">
                      En savoir plus
                      <ArrowRight className="size-4" aria-hidden />
                    </p>
                  )}
                </Card>
              </li>
            );
          })}
        </ul>
      </Container>
    </section>
  );
}

export function Activities() {
  return (
    <section id={sectionIds.activities} aria-labelledby="activities-title" className="border-b border-border bg-surface">
      <Container className="py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            id="activities-title"
            eyebrow="Compagnie ponctuelle ou hebdomadaire"
            title={`De la compagnie à domicile ${where}`}
            lead="Des moments à partager pour rompre l'isolement. C'est vous qui choisissez le programme."
          />
          <ButtonLink href={compagnie.path} variant="outline">
            Découvrir la compagnie
          </ButtonLink>
        </div>
        <div className="mt-10">
          <ActivityCards services={servicesIn("compagnie")} hrefFor={servicePath} linkLabel="En savoir plus" />
        </div>
      </Container>
    </section>
  );
}

export function Concierge() {
  return (
    <section id={sectionIds.concierge} aria-labelledby="concierge-title" className="border-b border-border">
      <Container className="py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            id="concierge-title"
            eyebrow="Aide à domicile"
            title={`Un coup de main au quotidien ${where}`}
            lead="Un seul interlocuteur pour la maison, les repas et les déplacements. À la carte, une fois ou régulièrement."
          />
          <ButtonLink href={offerPath(offers[2])} variant="outline">
            Découvrir l&apos;aide à domicile
          </ButtonLink>
        </div>
        <div className="mt-10">
          <ServiceCards services={servicesIn("conciergerie")} hrefFor={servicePath} linkLabel="En savoir plus" />
        </div>
        <p className="mt-6 max-w-3xl text-base text-muted-foreground">
          {site.name} est un service non médical : nous n&apos;assurons ni soins, ni toilette, ni prise de médicaments.
        </p>
      </Container>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    {
      title: "Vous prenez contact",
      text: "Répondez à quelques questions ou appelez-nous. Nous voulons comprendre ce qui vous ferait plaisir et ce qui vous soulagerait.",
    },
    {
      title: "Un accompagnant de confiance vient chez vous",
      text: "Nous travaillons avec des accompagnants de qualité, sérieux et à l'écoute. Pour l'aide à domicile, vous recevez un devis clair avant toute intervention.",
    },
    {
      title: "Vous continuez à votre rythme",
      text: "Une seule fois, chaque semaine ou de temps en temps. Vous retrouvez les mêmes personnes, et vous arrêtez quand vous voulez.",
    },
  ];
  return (
    <section id={sectionIds.how} aria-labelledby="how-title" className="border-b border-border">
      <Container className="py-16 sm:py-20">
        <SectionHeading id="how-title" eyebrow="Comment ça marche" title="Trois étapes, sans complication" />
        <div className="mt-10">
          <Steps steps={steps} horizontal />
        </div>
      </Container>
    </section>
  );
}

export function Pricing() {
  const { hourly, weekly } = site.prices;
  const [oneOff, regular, concierge] = offers;
  const plans = [
    {
      offer: oneOff,
      tag: "À la demande",
      prefix: null,
      amount: hourly,
      unit: "de l'heure",
      note: `Vous réglez ${euros(hourly)}, la moitié vous revient en crédit d'impôt. Une visite d'une à trois heures.`,
      features: ["L'activité qui vous fait envie", "Chez vous ou dehors", "Sans abonnement ni engagement"],
      cta: "Réserver une visite",
    },
    {
      offer: regular,
      tag: "Chaque semaine",
      prefix: "à partir de",
      amount: weekly,
      unit: "/mois",
      note: `Vous réglez ${euros(weekly)} par mois, la moitié vous revient en crédit d'impôt. Une heure chaque semaine.`,
      features: ["Toujours la même personne", "Le jour et l'heure qui vous conviennent", "Renouvellement mensuel, sans engagement"],
      cta: "Choisir cette formule",
    },
    {
      offer: concierge,
      tag: "À la carte",
      prefix: null,
      amount: null,
      unit: "",
      note: "Selon le service, la durée et la fréquence. Le devis vous donne le prix avant et après crédit d'impôt.",
      features: ["Devis gratuit avant toute intervention", "Service ponctuel ou régulier", "Aucun frais de dossier"],
      cta: "Demander un devis",
    },
  ];

  return (
    <section id={sectionIds.pricing} aria-labelledby="pricing-title" className="border-b border-border bg-surface">
      <Container className="py-16 sm:py-20">
        <SectionHeading
          id="pricing-title"
          eyebrow={`Nos tarifs ${where}`}
          title="Moitié prix après crédit d'impôt, sans engagement"
          lead={`${site.name} est déclaré services à la personne : la moitié de ce que vous payez vous revient en crédit d'impôt. Le prix barré est celui que vous réglez, le prix en grand ce qu'il vous coûte vraiment.`}
        />
        <ul className="mt-10 grid gap-6 lg:grid-cols-3">
          {plans.map((plan, i) => {
            const featured = i === 1;
            return (
              <li key={plan.offer.slug}>
                <Card className={cn("flex h-full flex-col p-7", featured && "border-primary ring-1 ring-primary")}>
                  <p className="font-mono text-sm font-medium text-primary">
                    {String(i + 1).padStart(2, "0")} / {plan.tag.toUpperCase()}
                  </p>
                  <h3 className="mt-3 text-2xl font-semibold text-navy">{plan.offer.name}</h3>
                  <p className="mt-1.5 text-base text-muted-foreground">{plan.offer.tagline}</p>
                  <div className="mt-6 text-navy lg:min-h-48">
                    <p className="h-6 text-base font-medium text-muted-foreground">{plan.prefix}</p>
                    {plan.amount ? (
                      <p className="mt-1">
                        <TaxCreditPrice amount={plan.amount} unit={plan.unit} size="card" />
                      </p>
                    ) : (
                      <p className="mt-1 text-5xl font-semibold tracking-tight">Sur devis</p>
                    )}
                    <p className="mt-3">
                      <Badge tone="success" className="px-3 py-1 text-sm">
                        {plan.amount ? "après 50 % de crédit d'impôt" : "50 % de crédit d'impôt sur les prestations éligibles"}
                      </Badge>
                    </p>
                    <p className="mt-3 text-[15px] text-muted-foreground">{plan.note}</p>
                  </div>
                  <ul className="mt-6 flex-1 space-y-3">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-3 text-base text-navy">
                        <Check className="mt-1 size-5 shrink-0 text-success" aria-hidden />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink
                    href={startHref({ offre: plan.offer.slug })}
                    variant={featured ? "primary" : "outline"}
                    className="mt-8 w-full"
                  >
                    {plan.cta}
                  </ButtonLink>
                </Card>
              </li>
            );
          })}
        </ul>
        <ul className="mt-6 max-w-3xl space-y-2.5 text-base text-muted-foreground">
          {[
            taxCredit.note,
            "Aucun frais de dossier ni d'inscription : vous payez le temps passé avec vous, rien d'autre.",
            "Plus d'une heure, ou plusieurs fois par semaine ? Dites-le-nous, nous vous faisons une proposition sur mesure.",
            "Si votre personne référente ne peut pas venir, nous proposons une autre date ou quelqu'un que vous acceptez.",
            "Les cafés, billets et achats pendant les rencontres restent à la charge de la personne accompagnée.",
          ].map((line) => (
            <li key={line} className="flex gap-3">
              <Check className="mt-1 size-5 shrink-0 text-primary" aria-hidden />
              {line}
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

export function Families() {
  const points = [
    {
      icon: Gift,
      title: "Une première rencontre, sans engagement",
      text: "Elle sert à faire connaissance. La suite se décide après, tranquillement.",
    },
    {
      icon: HeartHandshake,
      title: "C'est votre parent qui choisit",
      text: "L'activité, le rythme et l'envie de continuer appartiennent toujours à la personne accompagnée.",
    },
    {
      icon: CalendarCheck,
      title: "Nous nous occupons de l'organisation",
      text: "Le choix de la personne, les rendez-vous, les remplacements et le suivi, c'est nous.",
    },
  ];
  return (
    <section aria-labelledby="families-title" className="border-b border-border bg-surface">
      <Container className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-2 lg:gap-16">
        <div className="relative aspect-[3/2] overflow-hidden rounded-lg">
          <Image
            src="/images/famille.jpg"
            alt="Un père et sa fille rient en regardant un téléphone, à la terrasse d'un café du vieux Troyes."
            fill
            sizes="(min-width: 1024px) 600px, 100vw"
            className="object-cover"
          />
        </div>
        <div>
          <Eyebrow>Pour vous ou pour un proche</Eyebrow>
          <h2 id="families-title" className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">
            <span className="block">Tout près,</span>
            <span className="block">même quand on vit loin.</span>
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
            Vous habitez Paris, Lyon ou l&apos;étranger, et votre père ou votre mère vit {where} ou dans l&apos;
            {area.department} ? Vous aimeriez
            qu&apos;il ait de la compagnie, ou que quelqu&apos;un s&apos;occupe du jardin et des courses ? Vous faites la
            demande, nous organisons tout sur place.
          </p>
          <ul className="mt-7 space-y-5">
            {points.map((point) => (
              <li key={point.title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                  <point.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-navy">{point.title}</h3>
                  <p className="text-base text-muted-foreground">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <Link
            href={startHref({ who: "family" })}
            className="mt-7 inline-flex items-center gap-2 py-1 text-lg font-semibold text-primary underline-offset-4 hover:underline"
          >
            Prendre contact pour un proche
            <ArrowRight className="size-5" aria-hidden />
          </Link>
        </div>
      </Container>
    </section>
  );
}

/** Why Troyes, and where we go: the text about the city next to the map of the area served. */
export function Local() {
  const communes = area.communes.map((commune) => commune.name).join(", ");
  return (
    <section id={sectionIds.local} aria-labelledby="local-title" className="border-b border-border bg-surface">
      <Container className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <Eyebrow>
            {area.name} · {area.department} ({area.departmentCode})
          </Eyebrow>
          <h2 id="local-title" className="text-3xl font-semibold leading-tight text-navy sm:text-4xl">
            Bien vieillir chez soi, {where}
          </h2>
          <Prose className="mt-6" paragraphs={area.intro} />
          <ButtonLink href={routes.start} size="lg" className="mt-8">
            Prendre contact
            <ArrowRight aria-hidden />
          </ButtonLink>
          <p className="mt-4 text-base text-muted-foreground">
            Vous habitez un peu plus loin dans l&apos;{area.department} ? Dites-le-nous, on s&apos;arrange.
          </p>
        </div>
        <figure>
          <AreaMap />
          {/* The map leaves out the names on phones: they are listed here instead. */}
          <figcaption className="mt-4 text-base text-muted-foreground sm:hidden">{communes}.</figcaption>
        </figure>
      </Container>
    </section>
  );
}
