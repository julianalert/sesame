import { Suspense } from "react";
import { Footer } from "@/components/site/footer";
import { GoogleAds } from "@/components/site/google-ads";
import { Header } from "@/components/site/header";
import { PageViews } from "@/components/site/page-views";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="contenu">{children}</main>
      <Footer />
      {/* Reads the URL, which a prerendered page may not know yet. */}
      <Suspense>
        <PageViews />
      </Suspense>
      <GoogleAds />
    </>
  );
}
