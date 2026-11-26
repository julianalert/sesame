import type { MetadataRoute } from "next";
import { audiences } from "@/content/audiences";
import { compagnie } from "@/content/compagnie";
import { offerPath, offers } from "@/content/offers";
import { servicePath, services } from "@/content/services";
import { absoluteUrl, routes } from "@/lib/site";

/** Every indexable page: home, companionship, home help, each public, each service, contact. */
export default function sitemap(): MetadataRoute.Sitemap {
  const entry = (path: string, priority: number, changeFrequency: "weekly" | "monthly" | "yearly" = "monthly") => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  });
  return [
    entry("/", 1, "weekly"),
    entry(compagnie.path, 0.9),
    ...offers.filter((o) => o.category === "conciergerie").map((o) => entry(offerPath(o), 0.9)),
    ...audiences.map((audience) => entry(audience.path, 0.9)),
    ...services.map((service) => entry(servicePath(service), 0.8)),
    entry(routes.start, 0.6),
    entry(routes.legal, 0.1, "yearly"),
    entry(routes.privacy, 0.1, "yearly"),
  ];
}
