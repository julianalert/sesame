import Link from "next/link";
import { Menu } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { compagnie } from "@/content/compagnie";
import { offerPath, offers } from "@/content/offers";
import { routes } from "@/lib/site";

/** Anchors of the home page sections. */
export const sectionIds = {
  offers: "accompagnements",
  activities: "compagnie",
  concierge: "aide-a-domicile",
  how: "comment-ca-marche",
  pricing: "tarifs",
  local: "troyes",
  faq: "questions",
} as const;

export function Header() {
  const links = [
    { label: compagnie.name, to: compagnie.path },
    ...offers.filter((o) => o.category === "conciergerie").map((o) => ({ label: o.name, to: offerPath(o) })),
    { label: "Tarifs", to: `/#${sectionIds.pricing}` },
    { label: "Questions", to: `/#${sectionIds.faq}` },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface text-navy">
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-navy focus:px-4 focus:py-2 focus:text-white"
      >
        Aller au contenu
      </a>
      <div className="mx-auto flex min-h-20 max-w-7xl items-center justify-between gap-3 px-5 sm:px-10">
        <Link href={routes.home} aria-label="Sésame, accueil">
          <Logo tone="onLight" />
        </Link>

        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-6 whitespace-nowrap text-base font-medium text-navy/75 xl:flex"
        >
          {links.map((link) => (
            <Link key={link.to} href={link.to} className="transition-colors hover:text-primary">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <Link
            href={routes.login}
            className="hidden whitespace-nowrap text-base font-medium text-navy/75 transition-colors hover:text-primary sm:block"
          >
            Se connecter
          </Link>
          <ButtonLink href={routes.start} size="md" className="hidden h-11 px-4 sm:inline-flex">
            Prendre contact
          </ButtonLink>

          <details className="group relative xl:hidden">
            <summary
              aria-label="Menu"
              className="grid size-11 cursor-pointer list-none place-items-center rounded-lg text-navy hover:bg-accent [&::-webkit-details-marker]:hidden"
            >
              <Menu className="size-6" aria-hidden />
            </summary>
            <div className="absolute right-0 top-full mt-3 w-72 rounded-lg border border-border bg-surface p-3 text-navy shadow-card">
              <ButtonLink href={routes.start} className="mb-2 w-full sm:hidden">
                Prendre contact
              </ButtonLink>
              <nav aria-label="Navigation principale" className="flex flex-col">
                {links.map((link) => (
                  <Link key={link.to} href={link.to} className="rounded-md px-3 py-3 text-lg font-medium hover:bg-accent">
                    {link.label}
                  </Link>
                ))}
                <Link href={routes.login} className="rounded-md px-3 py-3 text-lg font-medium hover:bg-accent">
                  Se connecter
                </Link>
              </nav>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
