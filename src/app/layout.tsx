import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { Cairo, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import Splash from "@/components/Splash";
import FormGuard from "@/components/FormGuard";
import UpdateWatcher from "@/components/UpdateWatcher";
import { introBootScript } from "@/lib/intro";
import { themeBootScript } from "@/lib/theme";
import { I18nProvider } from "@/lib/i18n";
import { DEFAULT_LANG, LANG_COOKIE, htmlLang, isLang, isRtl } from "@/lib/i18n/config";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", weight: ["400", "500", "600", "700", "800"] });
const cairo = Cairo({ subsets: ["arabic", "latin"], variable: "--font-cairo", weight: ["400", "500", "600", "700", "800"] });

const SITE = "https://flixi-tawsil.vercel.app";
const DESC = "Flixi Wassali (فليكسي وصّالي) : application de transport de marchandises en Algérie. Publiez votre marchandise, comparez les prix des transporteurs vérifiés et suivez la livraison en direct, dans les 58 wilayas. تطبيق نقل السلع في الجزائر: انشر بضاعتك وقارن أسعار الناقلين الموثقين وتتبع التسليم مباشرة.";
export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "Flixi Wassali — فليكسي وصّالي | Transport de marchandises en Algérie", template: "%s | Flixi Wassali" },
  description: DESC,
  applicationName: "Flixi Wassali",
  keywords: ["Flixi Wassali", "Flixi Tawsil", "فليكسي وصالي", "transport de marchandises Algérie", "transporteur Algérie", "livraison Algérie", "camion Algérie", "نقل السلع الجزائر", "ناقل الجزائر", "58 wilayas"],
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: { type: "website", url: SITE, siteName: "Flixi Wassali", title: "Flixi Wassali — Transport de marchandises en Algérie", description: DESC, locale: "fr_DZ", alternateLocale: ["ar_DZ", "en_GB"], images: [{ url: "/icons/icon-512.png", width: 512, height: 512, alt: "Flixi Wassali" }] },
  twitter: { card: "summary", title: "Flixi Wassali — Transport de marchandises en Algérie", description: DESC, images: ["/icons/icon-512.png"] },
  appleWebApp: { capable: true, title: "Flixi Wassali", statusBarStyle: "default" },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }], apple: "/icons/apple-touch-icon.png" },
};
export const viewport: Viewport = { themeColor: "#ff2e7e", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const c = (await cookies()).get(LANG_COOKIE)?.value;
  const lang = isLang(c) ? c : DEFAULT_LANG;
  return (
    <html lang={htmlLang(lang)} dir={isRtl(lang) ? "rtl" : "ltr"} className={`${jakarta.variable} ${cairo.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: introBootScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeBootScript }} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([{ "@context": "https://schema.org", "@type": "WebSite", name: "Flixi Wassali", alternateName: ["Flixi Tawsil", "فليكسي وصّالي"], url: SITE, inLanguage: ["fr", "ar", "en"] }, { "@context": "https://schema.org", "@type": "MobileApplication", name: "Flixi Wassali", applicationCategory: "BusinessApplication", operatingSystem: "Android, iOS, Windows", url: SITE, description: DESC, areaServed: "DZ", offers: { "@type": "Offer", price: "0", priceCurrency: "DZD" } }]) }} />
        <I18nProvider initial={lang}>
          <Splash />
          <FormGuard />
          <UpdateWatcher />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
