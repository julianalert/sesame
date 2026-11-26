import type { Metadata } from "next";
import { audienceMeta, AudiencePage } from "@/components/site/audience-page";
import { getAudience } from "@/content/audiences";
import { pageMetadata } from "@/lib/seo";

const audience = getAudience("personnes-agees");

export const metadata: Metadata = pageMetadata({ ...audienceMeta(audience), image: audience.image });

export default function Page() {
  return <AudiencePage audience={audience} />;
}
