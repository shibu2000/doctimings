import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { getDirectoryIndexSafe, getTownDirectory } from "@/lib/server-api";
import { practitionersOf, specialtyLabel } from "@/lib/specialty";
import { notFoundMetadata, pageMetadata } from "@/lib/seo";
import { specialtySlug, townPath, townSpecialtyPath } from "@/lib/slug";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { districtName, townName } from "@/i18n/format";
import { TownView } from "@/components/directory/TownView";

const loadSpecialty = async (townId: string, specialty: string) => {
  const data = await getTownDirectory(townId, specialty);
  return data?.specialty ? { ...data, specialty: data.specialty } : null;
};

export async function townMetadata(lang: Lang, townId: string): Promise<Metadata> {
  const t = getDictionary(lang).townPage;
  const data = await getTownDirectory(townId);
  if (!data) return notFoundMetadata(t.notFound);
  const { town, specialties } = data;
  const name = townName(town, lang);
  const top = specialties
    .slice(0, 4)
    .map((s) => specialtyLabel(s.name, lang))
    .join(", ");
  return pageMetadata({
    lang,
    title: t.metaTitle(name),
    description: t.metaDescription(name, districtName(town.district, lang), town.doctorCount, town.establishmentCount, top),
    path: townPath(town.id),
    index: town.doctorCount > 0,
  });
}

export async function TownPageView({ lang, townId }: { lang: Lang; townId: string }) {
  const [data, index] = await Promise.all([getTownDirectory(townId), getDirectoryIndexSafe()]);
  if (!data) notFound();
  return <TownView lang={lang} data={data} towns={index?.towns} />;
}

export async function townSpecialtyMetadata(lang: Lang, townId: string, specialty: string): Promise<Metadata> {
  const t = getDictionary(lang).townPage;
  const data = await loadSpecialty(townId, specialty);
  if (!data) return notFoundMetadata(t.notFound);
  const { town, doctors, establishments } = data;
  const name = townName(town, lang);
  const subject = practitionersOf(data.specialty, lang);
  const names = doctors
    .slice(0, 3)
    .map((d) => d.fullName)
    .join(", ");
  return pageMetadata({
    lang,
    title: t.specialtyMetaTitle(subject, name),
    description: doctors.length
      ? t.specialtyMetaDescription(subject, name, districtName(town.district, lang), doctors.length, establishments.length, names, doctors.length > 3)
      : t.specialtyMetaEmpty(subject, name),
    path: townSpecialtyPath(town.id, data.specialty),
    index: doctors.length > 0,
  });
}

export async function TownSpecialtyPageView({ lang, townId, specialty }: { lang: Lang; townId: string; specialty: string }) {
  const [data, index] = await Promise.all([loadSpecialty(townId, specialty), getDirectoryIndexSafe()]);
  if (!data) notFound();
  if (specialty !== specialtySlug(data.specialty)) permanentRedirect(localePath(lang, townSpecialtyPath(data.town.id, data.specialty)));
  return <TownView lang={lang} data={data} towns={index?.towns} />;
}
