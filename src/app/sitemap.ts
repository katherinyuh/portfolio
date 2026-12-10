import type { MetadataRoute } from "next";
import { projects, siteConfig } from "@/lib/data";

// The pages search engines should find: home, About, and each project with a finished case study.
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: siteConfig.url, lastModified: now, priority: 1 },
    { url: `${siteConfig.url}/about`, lastModified: now, priority: 0.8 },
    { url: `${siteConfig.url}/fun`, lastModified: now, priority: 0.6 },
    ...projects
      .filter((p) => !p.comingSoon)
      .map((p) => ({ url: `${siteConfig.url}/work/${p.slug}`, lastModified: now, priority: 0.9 })),
  ];
}
