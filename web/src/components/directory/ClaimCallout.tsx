import React from "react";
import Link from "next/link";
import { Building } from "lucide-react";
import { button } from "@/lib/ui";
import { getDictionary, localePath, type Lang } from "@/i18n";

export const ClaimCallout: React.FC<{ lang: Lang; title: string; body: string }> = ({ lang, title, body }) => (
  <aside className="rounded-2xl border border-primary-soft bg-primary-tint p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div className="flex items-start gap-3">
      <span className="size-10 rounded-xl bg-surface text-primary flex items-center justify-center shrink-0 border border-primary-soft">
        <Building className="size-5" aria-hidden="true" />
      </span>
      <div>
        <h2 className="text-sm font-bold text-primary-dark">{title}</h2>
        <p className="text-xs text-muted mt-0.5">{body}</p>
      </div>
    </div>
    <Link href={localePath(lang, "/#for-clinics")} className={button("primary", "sm", "shrink-0 self-start sm:self-center")}>
      {getDictionary(lang).directory.partnerCta}
    </Link>
  </aside>
);
