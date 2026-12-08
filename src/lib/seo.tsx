import type { Metadata } from "next";
import { offerPath, offers } from "@/content/offers";
import type { Faq } from "@/content/services";
import { area } from "@/content/troyes";
import { isoDuration, type Video, youtubeEmbedUrl, youtubeThumbnails, youtubeWatchUrl } from "@/content/videos";
import { absoluteUrl, site } from "@/lib/site";

export const defaultOgImage = { url: "/images/hero.jpg", width: 2048, height: 1152 };

/**
 * Metadata of an indexable page: title, description, canonical URL and the
 * Open Graph card. `title` goes through the "%s | Sésame" template of the
 * root layout unless `absoluteTitle` is set.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  absoluteTitle = false,
}: {
  title: string;
  description: string;
  path: string;
  image?: { src: string; alt: string };
  absoluteTitle?: boolean;
}): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${site.name}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: site.name,
      locale: "fr_FR",
      type: "website",
      images: image ? [{ url: image.src, alt: image.alt }] : [defaultOgImage],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description },
  };
}

/** Structured data, escaped so that copy can never close the script tag. */
export function JsonLd({ data }: { data: object | object[] }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

const businessId = `${site.url}/#sesame`;

const places = () => [
  { "@type": "City", name: area.name },
  ...area.communes.map((commune) => ({ "@type": "City", name: commune.name })),
];

/**
 * The business, once, on the home page. It is a local business and nothing
 * else: one city, the communes around it, and the three offers. Every other
 * page points back to it as the provider.
 */
export function localBusinessLd() {
  const hasAddress = !!site.address.street;
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": businessId,
    name: site.name,
    description: area.description,
    url: site.url,
    logo: absoluteUrl("/brand/icon-sesame.png"),
    image: absoluteUrl(defaultOgImage.url),
    slogan: site.slogan,
    address: {
      "@type": "PostalAddress",
      ...(hasAddress ? { streetAddress: site.address.street } : {}),
      postalCode: (hasAddress && site.address.postalCode) || area.postalCode,
      addressLocality: (hasAddress && site.address.city) || area.name,
      addressRegion: area.region,
      addressCountry: site.country,
    },
    geo: { "@type": "GeoCoordinates", ...area.geo },
    areaServed: places(),
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: `Services de ${site.name} ${area.at}`,
      itemListElement: offers.map((offer) => ({
        "@type": "Offer",
        itemOffered: { "@type": "Service", name: offer.title, url: absoluteUrl(offerPath(offer)) },
      })),
    },
    ...(site.phone ? { telephone: site.phone } : {}),
    ...(site.email ? { email: site.email } : {}),
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${site.url}/#site`,
    url: site.url,
    name: site.name,
    inLanguage: "fr-FR",
    publisher: { "@id": businessId },
  };
}

/**
 * One service, provided by Sésame in and around Troyes. The services are open
 * to everyone, so no audience is stated unless the page is about one public
 * (older people, people with a disability).
 */
export function serviceLd({
  name,
  serviceType,
  category,
  description,
  path,
  image,
  audienceType,
}: {
  name: string;
  serviceType: string;
  /** The offer the service belongs to, e.g. "Aide à domicile". */
  category?: string;
  description: string;
  path: string;
  image?: string;
  /** The public the page is about, when it is about one. */
  audienceType?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    serviceType,
    ...(category ? { category } : {}),
    description,
    url: absoluteUrl(path),
    ...(image ? { image: absoluteUrl(image) } : {}),
    provider: { "@id": businessId },
    areaServed: places(),
    ...(audienceType ? { audience: { "@type": "PeopleAudience", audienceType } } : {}),
  };
}

export type Crumb = { name: string; path: string };

export function breadcrumbLd(crumbs: Crumb[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: absoluteUrl(crumb.path),
    })),
  };
}

export function faqLd(faq: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/** A YouTube video embedded on the page, with what is said in it. */
export function videoLd(video: Video) {
  return {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: video.title,
    description: video.description,
    thumbnailUrl: youtubeThumbnails(video),
    uploadDate: video.uploadDate,
    duration: isoDuration(video),
    embedUrl: youtubeEmbedUrl(video),
    sameAs: youtubeWatchUrl(video),
    inLanguage: "fr-FR",
    transcript: video.transcript.join(" "),
    publisher: { "@id": businessId },
  };
}
