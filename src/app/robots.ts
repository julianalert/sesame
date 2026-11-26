import type { MetadataRoute } from "next";
import { routes, site } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [routes.account, routes.admin, routes.login, "/auth"],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
