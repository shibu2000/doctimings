import React from "react";
import { CalendarClock } from "lucide-react";
import type { ScheduleOverride } from "@/types";
import { overrideSummary } from "@/lib/availability";
import { formatDateLabel } from "@/i18n/format";
import { getDictionary, type Lang } from "@/i18n";
import { BADGE, TONE } from "@/lib/tone";

const TYPE_TONE = {
  unavailable: TONE.danger,
  changed: TONE.warning,
  additional: TONE.success,
} as const;

interface UpcomingChangesProps {
  lang: Lang;
  overrides: ScheduleOverride[];
  placeName?: (establishmentId: string) => string | undefined;
}

export const UpcomingChanges: React.FC<UpcomingChangesProps> = ({ lang, overrides, placeName }) => {
  if (!overrides.length) return null;
  const t = getDictionary(lang).upcoming;
  return (
    <div className="flex flex-col gap-2">
      <h4 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted">
        <CalendarClock className="size-3.5 text-primary" aria-hidden="true" />
        {t.title}
      </h4>
      <ul className="flex flex-col gap-1.5">
        {overrides.map((o) => {
          const place = placeName?.(o.establishmentId);
          return (
            <li key={o.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="font-semibold text-ink w-24 shrink-0">{formatDateLabel(o.date, lang)}</span>
              <span className={`${BADGE} ${TYPE_TONE[o.overrideType].badge}`}>{t.types[o.overrideType]}</span>
              <span className="text-ink">{overrideSummary(o, lang)}</span>
              {place && <span className="text-muted">{t.atPlace(place)}</span>}
              {o.publicReason && <span className="text-muted">· {o.publicReason}</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
