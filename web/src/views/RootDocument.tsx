import "@/app/globals.css";
import type { Metadata, Viewport } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { bengaliFont, latinFont } from "@/lib/fonts";
import { getDictionary, OG_LOCALE, LANGS, type Lang } from "@/i18n";
import { I18nProvider } from "@/i18n/client";

export const rootMetadata = (lang: Lang): Metadata => {
  const t = getDictionary(lang).meta;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: t.siteTitle, template: `%s | ${SITE_NAME}` },
    description: t.siteDescription,
    applicationName: SITE_NAME,
    keywords: t.keywords,
    authors: [{ name: SITE_NAME }],
    formatDetection: { telephone: false },
    openGraph: {
      title: t.ogTitle,
      description: t.ogDescription,
      siteName: SITE_NAME,
      type: "website",
      locale: OG_LOCALE[lang],
      alternateLocale: LANGS.filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
      images: [{ url: "/apple-icon.png", width: 180, height: 180, alt: SITE_NAME }],
    },
    twitter: {
      card: "summary",
      title: t.ogTitle,
      description: t.ogDescription,
      images: ["/apple-icon.png"],
    },
  };
};

export const rootViewport: Viewport = {
  themeColor: "#0F766E",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export function RootDocument({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <html lang={lang} className={`${latinFont.variable} ${bengaliFont.variable}`}>
      <body className="bg-canvas text-ink antialiased min-h-screen flex flex-col">
        <I18nProvider lang={lang}>{children}</I18nProvider>
      </body>
    </html>
  );
}
