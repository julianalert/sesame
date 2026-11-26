import type { Metadata } from "next";
import { CompagniePage } from "@/components/site/compagnie-page";
import { compagnie } from "@/content/compagnie";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: compagnie.title,
  description: compagnie.description,
  path: compagnie.path,
  image: compagnie.image,
});

export default function Page() {
  return <CompagniePage />;
}
