import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { prismaRead } from "@/lib/db";
import { SITE_URL } from "@/lib/seoSchema";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const now = new Date();

  const specialists = await prismaRead.specialist.findMany({
    where: { isVisible: true },
    select: { id: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${SITE_URL}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/styles`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/shop`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.8,
    },
  ];

  const bookingRoutes: MetadataRoute.Sitemap = specialists.map((s) => ({
    url: `${SITE_URL}/book/${encodeURIComponent(s.id)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  return [...staticRoutes, ...bookingRoutes];
}
