import React from "react";
import type { Schedule } from "@/types";
import { sessionsByDay } from "@/lib/availability";
import { timeRange } from "@/lib/formatTime";
import { dayName, shiftName } from "@/i18n/format";
import { getDictionary, type Lang } from "@/i18n";

interface WeeklyTimetableProps {
  lang: Lang;
  schedules: Schedule[];
  caption: string;
}

export const WeeklyTimetable: React.FC<WeeklyTimetableProps> = ({ lang, schedules, caption }) => {
  const t = getDictionary(lang).weekly;
  const days = sessionsByDay(schedules);
  if (!days.some((d) => d.sessions.length)) {
    return (
      <p className="rounded-xl border border-dashed border-border bg-canvas p-3.5 text-xs text-muted text-center">
        {t.noRegular}
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-canvas text-left text-[11px] uppercase tracking-wider text-muted">
          <tr>
            <th scope="col" className="px-3 py-2 font-bold w-28">
              {t.day}
            </th>
            <th scope="col" className="px-3 py-2 font-bold">
              {t.timing}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {days.map(({ day, sessions }) => (
            <tr key={day} className={sessions.length ? "bg-surface" : "bg-surface text-subtle"}>
              <th scope="row" className="px-3 py-2.5 align-top text-left font-semibold text-ink">
                {dayName(day, lang)}
              </th>
              <td className="px-3 py-2.5">
                {sessions.length ? (
                  <ul className="flex flex-col gap-1">
                    {sessions.map((s) => (
                      <li key={s.id} className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-semibold text-ink tabular-nums">{timeRange(s.startTime, s.endTime, lang)}</span>
                        {s.shiftName && <span className="text-xs text-muted">{shiftName(s.shiftName, lang)}</span>}
                        {s.tokenPolicy && <span className="text-xs text-muted">· {s.tokenPolicy}</span>}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-xs">{t.noSitting}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
