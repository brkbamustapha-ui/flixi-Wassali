import type { MetadataRoute } from "next";
const SITE = "https://flixi-tawsil.vercel.app";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: ["/", "/client/login", "/driver/login", "/conditions", "/confidentialite", "/suppression-compte"], disallow: ["/admin", "/api/", "/auth/", "/onboarding", "/client/", "/driver/"] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
