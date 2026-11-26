import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { serviceMeta, ServicePage } from "@/components/site/service-page";
import { getService, pillarOf, services } from "@/content/services";
import { pageMetadata } from "@/lib/seo";

const pillar = "aide-a-domicile";
const find = (slug: string) => {
  const service = getService(slug);
  return service && pillarOf(service) === pillar ? service : undefined;
};

/**
 * This page reads the URL before rendering anything, on purpose: an unknown
 * address must answer with a real 404, which a streamed placeholder would turn
 * into a 200. Every valid address is prerendered, so navigations stay fast.
 */
export const instant = false;

export function generateStaticParams() {
  return services.filter((s) => pillarOf(s) === pillar).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/aide-a-domicile/[slug]">): Promise<Metadata> {
  const service = find((await params).slug);
  return service ? pageMetadata({ ...serviceMeta(service), image: service.image }) : {};
}

export default async function Page({ params }: PageProps<"/aide-a-domicile/[slug]">) {
  const service = find((await params).slug);
  if (!service) notFound();
  return <ServicePage service={service} />;
}
