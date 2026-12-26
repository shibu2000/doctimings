import Link from "next/link";
import { SearchX } from "lucide-react";
import { button } from "@/lib/ui";
import { getDictionary, localePath, type Lang } from "@/i18n";
import { SiteShell } from "@/components/directory/SiteShell";
import { EmptyState } from "@/components/EmptyState";

export function NotFoundView({ lang }: { lang: Lang }) {
  const t = getDictionary(lang);
  return (
    <SiteShell lang={lang}>
      <h1 className="sr-only">{t.notFound.metaTitle}</h1>
      <EmptyState
        icon={SearchX}
        title={t.notFound.heading}
        actions={
          <>
            <Link href={localePath(lang, "/")} className={button("primary")}>
              {t.common.searchNearYou}
            </Link>
            <Link href={localePath(lang, "/towns")} className={button("secondary")}>
              {t.common.browseTowns}
            </Link>
          </>
        }
      >
        <p>{t.notFound.body}</p>
      </EmptyState>
    </SiteShell>
  );
}
