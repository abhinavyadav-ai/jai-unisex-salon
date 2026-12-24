import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seoSchema";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/admin",
          "/admin-login",
          "/api",
          "/camera",
          "/profile",
          "/invoice",
        ],
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin-login",
          "/api",
          "/camera",
          "/profile",
          "/invoice",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
