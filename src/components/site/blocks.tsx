import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown, ChevronRight, Info, MapPin } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Badge, Card, Container, Eyebrow, SectionHeading, Slogan } from "@/components/ui/primitives";
import { afterTaxCredit, euros } from "@/content/home";
import type { Faq, Service } from "@/content/services";
import { area } from "@/content/troyes";
import { youtubeEmbedSrc, type Video } from "@/content/videos";
import { cn } from "@/lib/cn";
import type { Crumb } from "@/lib/seo";
import { routes, site } from "@/lib/site";
import { AreaMap } from "./area-map";
import { serviceIcons } from "./icons";

/** Visible trail. The matching structured data is added by the page. */
export function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Fil d'Ariane" className="border-b border-border bg-surface">
      <Container>
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 py-3 text-[15px] text-muted-foreground">
          {crumbs.map((crumb, i) => {
            const last = i === crumbs.length - 1;
            return (
              <li key={crumb.path} className="flex items-center gap-1.5">
                {i > 0 && <ChevronRight className="size-4 shrink-0" aria-hidden />}
                {last ? (
                  <span aria-current="page" className="font-medium text-navy">
                    {crumb.name}
                  </span>
                ) : (
                  <Link href={crumb.path} className="underline-offset-4 hover:text-navy hover:underline">
                    {crumb.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </Container>
    </nav>
  );
}

/**
 * Top of the main pages: the text over a full-width photograph that fades into
 * the page on the left, so the photograph must keep its subject in the right
 * half. On phones the photograph sits under the text instead.
 */
export function ImageHero({
  eyebrow,
  title,
  lead,
  cta,
  secondary,
  note,
  image,
  focus = "object-[70%_28%]",
  mobileFocus = "object-[78%_40%]",
}: {
  eyebrow: string;
  title: string;
  lead: string;
  cta: { label: string; href: string };
  secondary?: { label: string; href: string };
  note?: ReactNode;
  image: { src: string; alt: string };
  /** Which part of the photograph stays in view, on wide screens and on phones. */
  focus?: string;
  mobileFocus?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border">
      <Image
        src={image.src}
        alt={image.alt}
        fill
        priority
        sizes="100vw"
        className={cn("-z-20 hidden object-cover md:block", focus)}
      />
      <div aria-hidden className="hero-wash absolute inset-0 -z-10 hidden md:block" />

      <Container className="flex items-center py-12 md:min-h-[620px] md:py-16">
        <div className="max-w-[41rem]">
          <Eyebrow className="mb-5">{eyebrow}</Eyebrow>
          <h1 className="text-balance text-[2.3rem] font-semibold leading-[1.1] text-navy sm:text-[3.1rem]">{title}</h1>
          <p className="mt-6 max-w-lg text-xl leading-relaxed text-navy/80">{lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={cta.href} size="lg">
              {cta.label}
              <ArrowRight aria-hidden />
            </ButtonLink>
            {secondary && (
              <ButtonLink href={secondary.href} variant="outline" size="lg">
                {secondary.label}
              </ButtonLink>
            )}
          </div>
          {note && (
            <p className="mt-5 flex items-center gap-2 text-base text-navy/80">
              <Check className="size-5 shrink-0 text-primary" aria-hidden />
              <span>{note}</span>
            </p>
          )}
        </div>
      </Container>

      <div className="relative aspect-[4/3] md:hidden">
        <Image src={image.src} alt={image.alt} fill priority sizes="100vw" className={cn("object-cover", mobileFocus)} />
      </div>
    </section>
  );
}

/** Top of an inner page: heading, lead, calls to action and an optional picture. */
export function PageHero({
  eyebrow,
  title,
  lead,
  cta,
  secondary,
  note,
  image,
  aside,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  cta: { label: string; href: string };
  secondary?: { label: string; href: string };
  note?: ReactNode;
  image?: { src: string; alt: string };
  /** Shown in place of the picture when there is none. */
  aside?: ReactNode;
}) {
  return (
    <section className="border-b border-border">
      <Container className="grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <Eyebrow rule className="mb-5">
            {eyebrow}
          </Eyebrow>
          <h1 className="text-[2.2rem] font-semibold leading-[1.12] text-navy sm:text-5xl">{title}</h1>
          <p className="mt-6 max-w-xl text-xl leading-relaxed text-navy/80">{lead}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={cta.href} size="lg">
              {cta.label}
              <ArrowRight aria-hidden />
            </ButtonLink>
            {secondary && (
              <ButtonLink href={secondary.href} variant="outline" size="lg">
                {secondary.label}
              </ButtonLink>
            )}
          </div>
          {note && (
            <p className="mt-5 flex items-center gap-2 text-base text-navy/80">
              <Check className="size-5 shrink-0 text-primary" aria-hidden />
              <span>{note}</span>
            </p>
          )}
        </div>
        {image ? (
          <div className="relative aspect-[4/3] overflow-hidden rounded-lg">
            <Image
              src={image.src}
              alt={image.alt}
              fill
              priority
              sizes="(min-width: 1024px) 560px, 100vw"
              className="object-cover"
            />
          </div>
        ) : (
          aside
        )}
      </Container>
    </section>
  );
}

/**
 * A price said twice: what is charged, struck through, then what it costs once
 * the tax credit has come back. Screen readers hear which is which, and the
 * text around it must say that the second one is after the tax credit, so the
 * struck price is never read as a discount.
 */
export function TaxCreditPrice({
  amount,
  unit,
  size = "inline",
  className,
}: {
  amount: number;
  /** "de l'heure", "/mois". */
  unit?: string;
  /** `inline` sits in a sentence, `card` heads a price card. */
  size?: "inline" | "card";
  className?: string;
}) {
  const card = size === "card";
  return (
    <span className={cn(card ? "flex flex-wrap items-baseline gap-x-2.5 gap-y-1" : "whitespace-nowrap", className)}>
      <s className={cn("text-muted-foreground decoration-[1.5px]", card && "text-2xl font-medium")}>
        <span className="sr-only">Prix avant crédit d&apos;impôt : </span>
        {euros(amount)}
      </s>{" "}
      <strong className={cn("text-navy", card ? "text-5xl font-semibold tracking-tight" : "font-semibold")}>
        <span className="sr-only">Prix après crédit d&apos;impôt : </span>
        {afterTaxCredit(amount)}
      </strong>
      {unit && <span className={cn(card && "text-lg text-muted-foreground")}> {unit}</span>}
    </span>
  );
}

/** Paragraphs of running text, sized for older readers. */
export function Prose({ paragraphs, className }: { paragraphs: string[]; className?: string }) {
  return (
    <div className={cn("space-y-5 text-lg leading-relaxed text-muted-foreground", className)}>
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}

/**
 * A YouTube video under its own title, with what is said in it written out
 * below. The player loads only when the visitor scrolls near it.
 */
export function VideoSection({
  video,
  eyebrow = "En vidéo",
  className,
}: {
  video: Video;
  eyebrow?: string;
  className?: string;
}) {
  return (
    <section aria-labelledby="video-title" className={cn("border-b border-border", className)}>
      <Container className="py-16 sm:py-20">
        <SectionHeading id="video-title" eyebrow={eyebrow} title={video.title} className="max-w-3xl" />
        <div className="mt-10 aspect-video max-w-4xl overflow-hidden rounded-2xl border border-border bg-navy shadow-sm">
          <iframe
            src={youtubeEmbedSrc(video)}
            title={video.title}
            loading="lazy"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            className="size-full"
          />
        </div>
        <Prose className="mt-10 max-w-3xl" paragraphs={video.transcript} />
      </Container>
    </section>
  );
}

export function CheckList({ items, className }: { items: string[]; className?: string }) {
  return (
    <ul className={cn("space-y-3", className)}>
      {items.map((item) => (
        <li key={item} className="flex gap-3 text-lg text-navy">
          <Check className="mt-1.5 size-5 shrink-0 text-success" aria-hidden />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** States plainly what a service is not, wherever it could be mistaken for care. */
export function LimitsNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-3 rounded-lg bg-muted px-5 py-4 text-base leading-relaxed text-navy">
      <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

/** Photo cards, for the companionship activities. */
export function ActivityCards({
  services,
  hrefFor,
  linkLabel,
}: {
  services: Service[];
  hrefFor: (service: Service) => string;
  linkLabel: string;
}) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => (
        <li key={service.slug}>
          <Card className="group relative flex h-full flex-col overflow-hidden transition-colors hover:border-primary/40">
            {service.image && (
              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                  src={service.image.src}
                  alt={service.image.alt}
                  fill
                  sizes="(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105"
                />
                {service.onRequest && (
                  <Badge tone="primary" className="absolute left-3 top-3 bg-surface text-sm shadow-card">
                    Sur demande
                  </Badge>
                )}
              </div>
            )}
            <div className="flex flex-1 flex-col p-6">
              <h3 className="text-xl font-semibold leading-snug text-navy">
                <Link href={hrefFor(service)} className="after:absolute after:inset-0">
                  {service.name}
                </Link>
              </h3>
              <p className="mt-2.5 flex-1 text-base leading-relaxed text-muted-foreground">{service.short}</p>
              <p className="mt-4 inline-flex items-center gap-2 self-start text-base font-semibold text-primary group-hover:underline">
                {linkLabel}
                <ArrowRight className="size-4" aria-hidden />
              </p>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/** Icon cards, for the concierge services. */
export function ServiceCards({
  services,
  hrefFor,
  linkLabel,
}: {
  services: Service[];
  hrefFor: (service: Service) => string;
  linkLabel: string;
}) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((service) => {
        const Icon = serviceIcons[service.slug];
        return (
          <li key={service.slug}>
            <Card className="group relative flex h-full flex-col p-6 transition-colors hover:border-primary/40">
              <div className="flex items-start justify-between gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent text-primary">
                  <Icon className="size-6" aria-hidden />
                </span>
                {service.onRequest && <Badge tone="primary">Sur demande</Badge>}
              </div>
              <h3 className="mt-4 text-xl font-semibold leading-snug text-navy">
                <Link href={hrefFor(service)} className="after:absolute after:inset-0">
                  {service.name}
                </Link>
              </h3>
              <p className="mt-2 flex-1 text-base leading-relaxed text-muted-foreground">{service.short}</p>
              <p className="mt-4 inline-flex items-center gap-2 text-base font-semibold text-primary group-hover:underline">
                {linkLabel}
                <ArrowRight className="size-4" aria-hidden />
              </p>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

export function Steps({
  steps,
  vars = {},
  horizontal = false,
}: {
  steps: { title: string; text: string }[];
  vars?: Record<string, string>;
  /** Side by side on wide screens, joined by a dotted line. Stacked otherwise. */
  horizontal?: boolean;
}) {
  const fill = (text: string) => text.replace(/\{(\w+)\}/g, (match, key) => vars[key] ?? match);
  return (
    <ol className={horizontal ? "grid gap-7 md:grid-cols-3 md:gap-10" : "space-y-7"}>
      {steps.map((step, i) => (
        <li key={step.title} className={cn("flex gap-5", horizontal && "md:block")}>
          <div className={cn("flex shrink-0 items-start", horizontal && "md:mb-5 md:items-center")}>
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-lg bg-accent font-mono text-base font-bold text-primary"
            >
              {String(i + 1).padStart(2, "0")}
            </span>
            {horizontal && i < steps.length - 1 && (
              // Runs through the gap and stops short of the next number.
              <span aria-hidden className="-mr-6 ml-4 hidden flex-1 border-t-2 border-dotted border-primary/35 md:block" />
            )}
          </div>
          <div>
            <h3 className="text-xl font-semibold text-navy">{step.title}</h3>
            <p className="mt-1.5 text-base leading-relaxed text-muted-foreground">{fill(step.text)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <details key={item.q} className="group rounded-lg border border-border bg-surface shadow-card">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-lg font-semibold text-navy [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="px-5 pb-5 text-base leading-relaxed text-muted-foreground">{item.a}</p>
        </details>
      ))}
    </div>
  );
}

export function FaqSection({
  id,
  title,
  eyebrow = "Questions fréquentes",
  items,
  className,
}: {
  id?: string;
  title: string;
  eyebrow?: string;
  items: Faq[];
  className?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id ?? "faq"}-title`} className={cn("border-b border-border", className)}>
      <Container className="grid gap-10 py-16 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
        <SectionHeading id={`${id ?? "faq"}-title`} eyebrow={eyebrow} title={title} />
        <FaqList items={items} />
      </Container>
    </section>
  );
}

/** Districts of Troyes and neighbouring communes that are served. */
export function AreaSection({
  title,
  map = false,
}: {
  title: string;
  /** Shows the map of the area next to the lists. */
  map?: boolean;
}) {
  const chip = "rounded-full border border-border bg-background px-3.5 py-1.5 text-base text-navy";
  const heading = (
    <SectionHeading
      id="zone-title"
      eyebrow="Zone d'intervention"
      title={title}
      lead={`Nous nous déplaçons dans tous les quartiers ${area.of} et dans les communes voisines. Vous habitez un peu plus loin dans l'${area.department} ? Dites-le-nous, on s'arrange.`}
    />
  );
  const districts = (
    <div>
      <h3 className="flex items-center gap-2 text-xl font-semibold text-navy">
        <MapPin className="size-5 text-primary" aria-hidden />
        Quartiers {area.of}
      </h3>
      <ul className="mt-4 flex flex-wrap gap-2">
        {area.districts.map((district) => (
          <li key={district} className={chip}>
            {district}
          </li>
        ))}
      </ul>
    </div>
  );
  const communes = (
    <div>
      <h3 className="flex items-center gap-2 text-xl font-semibold text-navy">
        <MapPin className="size-5 text-primary" aria-hidden />
        Communes voisines
      </h3>
      <ul className="mt-4 flex flex-wrap gap-2">
        {area.communes.map((commune) => (
          <li key={commune.name} className={chip}>
            {commune.name} <span className="text-muted-foreground">({commune.postalCode})</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <section aria-labelledby="zone-title" className="border-b border-border bg-surface">
      {map ? (
        <Container className="grid items-center gap-10 py-16 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            {heading}
            <div className="mt-10 space-y-8">
              {districts}
              {communes}
            </div>
          </div>
          <AreaMap />
        </Container>
      ) : (
        <Container className="py-16 sm:py-20">
          {heading}
          <div className="mt-10 grid gap-10 lg:grid-cols-2">
            {districts}
            {communes}
          </div>
        </Container>
      )}
    </section>
  );
}

/** Closing band with the main call to action. */
export function CtaBand({
  title,
  lead,
  href = routes.start,
  label = "Prendre contact",
}: {
  title: string;
  /** A sentence under the title. */
  lead?: string;
  href?: string;
  label?: string;
}) {
  return (
    // A navy card on the page background, so that it stands apart from the navy footer.
    // Pulled up over the rule under the section before it, which it hides.
    <section className="relative -mt-0.5 bg-background py-12 sm:py-16">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-8 rounded-xl bg-navy px-6 py-10 text-white shadow-card sm:px-12 sm:py-14">
          <div className="max-w-3xl">
            <Slogan className="mb-3 text-[13px] text-white/65">{site.slogan}</Slogan>
            <h2 className="text-balance text-3xl font-semibold leading-tight">{title}</h2>
            {lead && <p className="mt-3 text-lg text-white/90">{lead}</p>}
          </div>
          <ButtonLink href={href} size="lg">
            {label}
            <ArrowRight aria-hidden />
          </ButtonLink>
        </div>
      </Container>
    </section>
  );
}
