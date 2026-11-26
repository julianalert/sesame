import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { dict } from "@/i18n/get-dictionary";
import { routes } from "@/lib/site";

export const metadata: Metadata = { title: dict.common.notFoundTitle };

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-5 py-16">
      <div className="max-w-md text-center">
        <div className="flex justify-center">
          <Logo tone="onLight" />
        </div>
        <h1 className="mt-8 text-3xl font-semibold text-navy">{dict.common.notFoundTitle}</h1>
        <p className="mt-3 text-lg text-muted-foreground">{dict.common.notFoundText}</p>
        <ButtonLink href={routes.home} className="mt-8">
          {dict.common.backHome}
        </ButtonLink>
      </div>
    </main>
  );
}
