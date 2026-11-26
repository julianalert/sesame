import { site, telHref } from "@/lib/site";

export type LegalSection = { title: string; text: string };

/** Plain text page: privacy policy, legal notice. Ends with the contact details. */
export function LegalPage({ title, sections }: { title: string; sections: LegalSection[] }) {
  const hasContact = site.address.street || site.email || site.phone;
  return (
    <article className="mx-auto w-full max-w-3xl px-5 py-12 sm:py-16">
      <h1 className="text-4xl font-semibold text-navy">{title}</h1>
      <div className="mt-8 space-y-8">
        {sections.map((section) => (
          <section key={section.title}>
            <h2 className="text-xl font-semibold text-navy">{section.title}</h2>
            <p className="mt-2 text-lg leading-relaxed text-muted-foreground">{section.text}</p>
          </section>
        ))}
        {hasContact && (
          <section>
            <h2 className="text-xl font-semibold text-navy">Contact</h2>
            <address className="mt-2 text-lg not-italic leading-relaxed text-muted-foreground">
              {site.legal.company || site.name}
              {site.address.street && (
                <>
                  <br />
                  {site.address.street}, {site.address.postalCode} {site.address.city}
                </>
              )}
              {site.email && (
                <>
                  <br />
                  <a href={`mailto:${site.email}`} className="text-primary underline">
                    {site.email}
                  </a>
                </>
              )}
              {site.phone && (
                <>
                  <br />
                  <a href={telHref(site.phone)} className="text-primary underline">
                    {site.phone}
                  </a>
                </>
              )}
            </address>
          </section>
        )}
      </div>
    </article>
  );
}
