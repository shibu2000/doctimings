import type { Metadata } from "next";
import { getDirectoryIndexSafe } from "@/lib/server-api";
import { pageMetadata } from "@/lib/seo";
import { getDictionary, type Lang } from "@/i18n";
import { HomeClient } from "@/components/HomeClient";
import { HomeDirectory } from "@/components/directory/HomeDirectory";

export const homeMetadata = (lang: Lang): Metadata => {
  const t = getDictionary(lang).meta;
  return { ...pageMetadata({ lang, title: t.siteTitle, description: t.siteDescription, path: "/" }), title: { absolute: t.siteTitle } };
};

export async function HomeView({ lang }: { lang: Lang }) {
  const index = await getDirectoryIndexSafe();
  const towns = index?.towns ?? [];
  return (
    <HomeClient directory={towns.length ? <HomeDirectory lang={lang} towns={towns} /> : null} footerTowns={towns} />
  );
}
