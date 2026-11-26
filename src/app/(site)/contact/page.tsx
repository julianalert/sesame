import type { Metadata } from "next";
import { Suspense } from "react";
import { Quiz } from "@/components/quiz/quiz";
import { services } from "@/content/services";
import { dict } from "@/i18n/get-dictionary";
import { pageMetadata } from "@/lib/seo";
import { routes, site } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Prendre contact à Troyes",
  description: `Contactez ${site.name} à Troyes : quelques questions pour nous dire ce que vous recherchez, compagnie ou aide au quotidien, et nous vous rappelons. Sans engagement.`,
  path: routes.start,
});

export default function QuizPage() {
  return (
    <div className="mx-auto min-h-[70dvh] w-full max-w-2xl px-5 py-10 sm:py-14">
      <p className="mb-8 text-lg text-muted-foreground">
        <span className="font-semibold text-navy">{dict.quiz.title}.</span> {dict.quiz.intro}
      </p>
      <Suspense fallback={<p className="text-muted-foreground">{dict.common.loading}</p>}>
        <Quiz
          q={dict.quiz}
          services={services.map(({ slug, name, categories }) => ({ slug, name, categories }))}
          errors={{ generic: dict.common.genericError, notConfigured: dict.common.notConfigured }}
          phone={site.phone}
          homeHref={routes.home}
          privacyHref={routes.privacy}
        />
      </Suspense>
    </div>
  );
}
