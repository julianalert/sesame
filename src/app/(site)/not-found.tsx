import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { compagnie } from "@/content/compagnie";
import { dict } from "@/i18n/get-dictionary";
import { routes } from "@/lib/site";

export const metadata: Metadata = { title: dict.common.notFoundTitle };

/** Not-found page of the public site: keeps the header and the footer. */
export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center sm:py-28">
      <h1 className="text-4xl font-semibold text-navy">{dict.common.notFoundTitle}</h1>
      <p className="mt-4 text-lg text-muted-foreground">{dict.common.notFoundText}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <ButtonLink href={routes.home}>{dict.common.backHome}</ButtonLink>
        <ButtonLink href={compagnie.path} variant="outline">
          Compagnie
        </ButtonLink>
        <ButtonLink href="/aide-a-domicile" variant="outline">
          Aide à domicile
        </ButtonLink>
      </div>
    </div>
  );
}
