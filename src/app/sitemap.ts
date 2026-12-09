import type { MetadataRoute } from "next";
const SITE = "https://flixi-tawsil.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${SITE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE}/client/login`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/driver/login`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${SITE}/confidentialite`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/suppression-compte`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE}/conditions`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];
}
