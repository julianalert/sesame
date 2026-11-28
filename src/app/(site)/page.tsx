import type { Metadata } from "next";
import { CtaBand, FaqSection } from "@/components/site/blocks";
import { sectionIds } from "@/components/site/header";
import {
  Audiences,
  Guarantees,
  Hero,
  HowItWorks,
  Local,
  Needs,
  Offers,
  Pricing,
  TrustRow,
} from "@/components/site/sections";
import { closing, generalFaq } from "@/content/home";
import { faqLd, JsonLd, localBusinessLd, websiteLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The home page is the page about Troyes: there is no separate city page. */
export default function HomePage() {
  const faq = generalFaq();
  return (
    <>
      <JsonLd data={[localBusinessLd(), websiteLd(), faqLd(faq)]} />
      <Hero />
      <TrustRow />
      <Needs />
      <Offers />
      <Audiences />
      <Guarantees />
      {/* Hidden for now, still in sections.tsx: <Activities />, <Concierge /> and <Families />. */}
      <Local />
      <HowItWorks />
      <Pricing />
      <FaqSection id={sectionIds.faq} title="Ce qu'on nous demande souvent" items={faq} />
      <CtaBand {...closing} />
    </>
  );
}
