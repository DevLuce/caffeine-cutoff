import type { MetadataRoute } from "next";
import { DRINK_CATALOG } from "@/lib/caffeine/catalog";
import {
  ALL_VERIFIED_QUESTIONS,
  CUTOFF_TIME_SLOTS,
  GATE0_WEEK_START,
  SITE_URL,
} from "@/lib/caffeine/verified-findings";
import { CAFFEINE_CATEGORY_KEYS } from "@/lib/genrank/types";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(`${GATE0_WEEK_START}T00:00:00+09:00`);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified, changeFrequency: "weekly", priority: 1.0 },
    {
      url: `${SITE_URL}/audit/misleading`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/weekly`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];

  const categoryRoutes: MetadataRoute.Sitemap = CAFFEINE_CATEGORY_KEYS.map(
    (key) => ({
      url: `${SITE_URL}/category/${key}`,
      lastModified,
      changeFrequency: "weekly",
      priority: 0.85,
    }),
  );

  const drinkRoutes: MetadataRoute.Sitemap = DRINK_CATALOG.map((drink) => ({
    url: `${SITE_URL}/drink/${drink.id}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const cutoffRoutes: MetadataRoute.Sitemap = CUTOFF_TIME_SLOTS.map((slot) => ({
    url: `${SITE_URL}/cutoff/${slot.slug}`,
    lastModified,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const questionRoutes: MetadataRoute.Sitemap = ALL_VERIFIED_QUESTIONS.map(
    (q) => ({
      url: `${SITE_URL}/question/${q.slug}`,
      lastModified,
      changeFrequency: "weekly",
      priority: q.isCoreAudited ? 0.85 : 0.7,
    }),
  );

  return [
    ...staticRoutes,
    ...categoryRoutes,
    ...drinkRoutes,
    ...cutoffRoutes,
    ...questionRoutes,
  ];
}
