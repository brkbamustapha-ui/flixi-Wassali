import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Flixi Wassali — فليكسي وصّالي",
    short_name: "Flixi Wassali",
    description: "Transport de marchandises partout en Algérie · نقل السلع في كامل الجزائر",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ff2e7e",
    lang: "fr",
    categories: ["business", "logistics", "travel"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Espace client", url: "/client", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Espace transporteur", url: "/driver", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
