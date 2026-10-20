import type { MetadataRoute } from "next";
import { siteConfig } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/account",
        "/admin",
        "/api",
        "/bar",
        "/cashier",
        "/cart",
        "/checkout",
        "/kitchen",
        "/login",
        "/order-success",
        "/orders",
        "/payment",
      ],
    },
    sitemap: `${siteConfig.url}/sitemap.xml`,
  };
}
