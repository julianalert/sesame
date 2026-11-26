import type { Metadata } from "next";
import { offerMeta, OfferPage } from "@/components/site/offer-page";
import { getOffer } from "@/content/offers";
import { pageMetadata } from "@/lib/seo";

const offer = getOffer("aide-a-domicile")!;

export const metadata: Metadata = pageMetadata({ ...offerMeta(offer), image: offer.image });

export default function Page() {
  return <OfferPage offer={offer} />;
}
