import type { MetadataRoute } from "next";
import { getDirectoryIndex } from "@/lib/server-api";
import { absoluteUrl, languageAlternates } from "@/lib/seo";
import { clinicPath, doctorPath, townPath, townSpecialtyPath } from "@/lib/slug";
import { LANGS, localePath } from "@/i18n/config";

export const revalidate = 1800;

type Entry = MetadataRoute.Sitemap[number];

interface PageEntry {
  path: string;
  changeFrequency: Entry["changeFrequency"];
  priority: number;
  lastModified?: Date;
}

const STATIC_PAGES: PageEntry[] = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/towns", changeFrequency: "weekly", priority: 0.8 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
];

const toDate = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

const expand = (pages: PageEntry[]): MetadataRoute.Sitemap =>
  pages.flatMap(({ path, ...rest }) => {
    const languages = languageAlternates(path);
    return LANGS.map((lang) => ({ url: absoluteUrl(localePath(lang, path)), ...rest, alternates: { languages } }));
  });

const directoryPages = async (): Promise<PageEntry[]> => {
  const index = await getDirectoryIndex();
  if (!index) return [];
  const towns = index.towns.filter((t) => t.doctorCount > 0);
  const activeClinics = new Set(index.doctors.flatMap((d) => d.establishmentIds));
  return [
    ...towns.map((t) => ({ path: townPath(t.id), changeFrequency: "daily" as const, priority: 0.8 })),
    ...towns.flatMap((t) =>
      t.specialties.filter((s) => s.count > 0).map((s) => ({ path: townSpecialtyPath(t.id, s.name), changeFrequency: "daily" as const, priority: 0.7 }))
    ),
    ...index.doctors
      .filter((d) => d.establishmentIds.length > 0)
      .map((d) => ({ path: doctorPath(d), lastModified: toDate(d.updatedAt), changeFrequency: "daily" as const, priority: 0.9 })),
    ...index.establishments
      .filter((e) => activeClinics.has(e.id))
      .map((e) => ({ path: clinicPath(e), lastModified: toDate(e.updatedAt), changeFrequency: "daily" as const, priority: 0.7 })),
  ];
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const dynamic = await directoryPages().catch(() => []);
  return expand([...STATIC_PAGES, ...dynamic]);
}
