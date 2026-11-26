import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Slogan } from "@/components/ui/primitives";
import { audiences } from "@/content/audiences";
import { compagnie } from "@/content/compagnie";
import { offerPath, offers } from "@/content/offers";
import { servicePath, servicesIn } from "@/content/services";
import { area } from "@/content/troyes";
import { routes, site, telHref } from "@/lib/site";
import { sectionIds } from "./header";

const linkClass = "text-white/75 transition-colors hover:text-white";

/** Every page of the site is one click away from any other. */
export function Footer() {
  const concierge = offers.find((o) => o.category === "conciergerie")!;
  return (
    <footer className="border-t border-white/10 bg-navy text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-10 md:grid-cols-2 lg:grid-cols-[1.1fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-base leading-relaxed text-white/75">
            Services à la personne {area.at} et dans les communes voisines : aide à domicile et compagnie, pour tous,
            avec des personnes que vous connaissez.
          </p>
          <Slogan className="mt-4 text-sm text-white/55">{site.slogan}</Slogan>
        </div>

        <nav aria-label={`Compagnie ${area.at}`}>
          <h2 className="text-base font-semibold">
            <Link href={compagnie.path} className="hover:underline">
              Compagnie {area.at}
            </Link>
          </h2>
          <ul className="mt-4 space-y-2.5 text-base">
            {offers
              .filter((o) => o.category === "compagnie")
              .map((offer) => (
                <li key={offer.slug}>
                  <Link href={offerPath(offer)} className={linkClass}>
                    {offer.name}
                  </Link>
                </li>
              ))}
            {servicesIn("compagnie")
              .filter((s) => !s.categories.includes("conciergerie"))
              .map((service) => (
                <li key={service.slug}>
                  <Link href={servicePath(service)} className={linkClass}>
                    {service.name}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <nav aria-label={`Aide à domicile ${area.at}`}>
          <h2 className="text-base font-semibold">
            <Link href={offerPath(concierge)} className="hover:underline">
              Aide à domicile {area.at}
            </Link>
          </h2>
          <ul className="mt-4 space-y-2.5 text-base">
            {servicesIn("conciergerie").map((service) => (
              <li key={service.slug}>
                <Link href={servicePath(service)} className={linkClass}>
                  {service.name}
                </Link>
              </li>
            ))}
            {audiences.map((audience) => (
              <li key={audience.slug}>
                <Link href={audience.path} className={linkClass}>
                  {audience.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="text-base font-semibold">Contact</h2>
          <address className="mt-4 space-y-3 text-base not-italic text-white/75">
            <p className="flex gap-2.5">
              <MapPin className="mt-1 size-4 shrink-0" aria-hidden />
              <span>
                {site.address.street ? (
                  <>
                    {site.address.street}
                    <br />
                    {site.address.postalCode} {site.address.city}
                  </>
                ) : (
                  <>
                    {area.around}
                    <br />
                    {area.department} ({area.departmentCode})
                  </>
                )}
              </span>
            </p>
            {site.phone && (
              <p className="flex gap-2.5">
                <Phone className="mt-1 size-4 shrink-0" aria-hidden />
                <a href={telHref(site.phone)} className="hover:text-white">
                  {site.phone}
                </a>
              </p>
            )}
            {site.email && (
              <p className="flex gap-2.5">
                <Mail className="mt-1 size-4 shrink-0" aria-hidden />
                <a href={`mailto:${site.email}`} className="[overflow-wrap:anywhere] hover:text-white">
                  {site.email}
                </a>
              </p>
            )}
          </address>
          <ul className="mt-6 space-y-2.5 text-base">
            <li>
              <Link href={routes.start} className={linkClass}>
                Prendre contact
              </Link>
            </li>
            <li>
              <Link href={`/#${sectionIds.pricing}`} className={linkClass}>
                Tarifs
              </Link>
            </li>
            <li>
              <Link href={`/#${sectionIds.faq}`} className={linkClass}>
                Questions fréquentes
              </Link>
            </li>
            <li>
              <Link href={routes.login} className={linkClass}>
                Espace client
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-5 sm:px-10">
          <p className="text-sm text-white/55">
            © 2026 {site.name}. Tous droits réservés. Service de compagnie et d&apos;aide au quotidien, non médical.
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <li>
              <Link href={routes.legal} className={linkClass}>
                Mentions légales
              </Link>
            </li>
            <li>
              <Link href={routes.privacy} className={linkClass}>
                Confidentialité
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
