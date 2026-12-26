import type { Metadata } from "next";
import type { Establishment, Schedule } from "@/types";
import { HREFLANG, LANGS, OG_LOCALE, localePath, type Lang } from "@/i18n/config";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { stripDoctorPrefix } from "@/lib/slug";

export const absoluteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

export const doctorDisplayName = (fullName: string) => {
  const name = stripDoctorPrefix(fullName);
  return name ? `Dr. ${name}` : fullName;
};

const DEFAULT_IMAGE = { url: "/apple-icon.png", width: 180, height: 180, alt: SITE_NAME };

export const languageAlternates = (path: string) => ({
  ...Object.fromEntries(LANGS.map((lang) => [HREFLANG[lang], absoluteUrl(localePath(lang, path))])),
  "x-default": absoluteUrl(localePath("en", path)),
});

interface PageMetadataInput {
  lang: Lang;
  title: string;
  description: string;
  path: string;
  index?: boolean;
  generatedImage?: boolean;
}

export const pageMetadata = ({ lang, title, description, path, index = true, generatedImage = false }: PageMetadataInput): Metadata => {
  const url = localePath(lang, path);
  return {
    title,
    description,
    alternates: { canonical: url, languages: languageAlternates(path) },
    robots: index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: "website",
      locale: OG_LOCALE[lang],
      alternateLocale: LANGS.filter((l) => l !== lang).map((l) => OG_LOCALE[l]),
      ...(generatedImage ? {} : { images: [DEFAULT_IMAGE] }),
    },
    twitter: generatedImage
      ? { card: "summary_large_image", title, description }
      : { card: "summary", title, description, images: [DEFAULT_IMAGE.url] },
  };
};

export const notFoundMetadata = (title: string): Metadata => ({ title, robots: { index: false, follow: true } });

export const breadcrumbSchema = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: absoluteUrl(item.path),
  })),
});

export const openingHours = (schedules: Schedule[]) =>
  schedules
    .filter((s) => s.isActive !== false)
    .map((s) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${s.dayOfWeek}`,
      opens: s.startTime.slice(0, 5),
      closes: s.endTime.slice(0, 5),
    }));

export const postalAddress = (clinic: Establishment) => ({
  "@type": "PostalAddress",
  ...(clinic.address ? { streetAddress: clinic.address } : {}),
  ...(clinic.subDistrict ? { addressLocality: clinic.subDistrict } : {}),
  addressRegion: "West Bengal",
  ...(clinic.pinCode ? { postalCode: clinic.pinCode } : {}),
  addressCountry: "IN",
});

export const hasCoordinates = (clinic: Pick<Establishment, "latitude" | "longitude">) =>
  Number.isFinite(clinic.latitude) && Number.isFinite(clinic.longitude) && !(clinic.latitude === 0 && clinic.longitude === 0);

export const clinicSchema = (clinic: Establishment, url: string, extra: Record<string, unknown> = {}) => ({
  "@type": "MedicalClinic",
  name: clinic.name,
  url,
  address: postalAddress(clinic),
  ...(hasCoordinates(clinic) ? { geo: { "@type": "GeoCoordinates", latitude: clinic.latitude, longitude: clinic.longitude } } : {}),
  ...(clinic.phone ? { telephone: clinic.phone } : {}),
  ...extra,
});

export const mapsLink = (clinic: Pick<Establishment, "latitude" | "longitude" | "name" | "address">) =>
  hasCoordinates(clinic)
    ? `https://www.google.com/maps/search/?api=1&query=${clinic.latitude},${clinic.longitude}`
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([clinic.name, clinic.address].filter(Boolean).join(", "))}`;

export const serializeJsonLd = (data: unknown) =>
  JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
