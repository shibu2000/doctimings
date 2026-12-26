"use client";

import React from "react";
import { Clock, DoorOpen, Hourglass, LogOut, MessageSquareText, Ticket } from "lucide-react";
import type { Live, LiveStatusKind } from "@/types";
import { formatTime } from "@/lib/formatTime";
import { isStale, liveAge, liveHeadline } from "@/lib/live";
import { relativeAge } from "@/i18n/format";
import { useI18n } from "@/i18n/client";
import { useNow } from "@/hooks/useNow";
import { BADGE, PANEL, TONE, type ToneClasses } from "@/lib/tone";

const LIVE_TONE: Record<LiveStatusKind | "stale", ToneClasses> = {
  arrived: TONE.success,
  late: TONE.warning,
  left: TONE.neutral,
  stale: TONE.muted,
};

const ICON: Record<LiveStatusKind, React.ElementType> = { arrived: DoorOpen, late: Hourglass, left: LogOut };

const useLiveView = (live: Live) => {
  const now = useNow();
  const { lang, t } = useI18n();
  const stale = isStale(live, now);
  return {
    stale,
    pulsing: !stale && live.status !== "left",
    tone: LIVE_TONE[stale ? "stale" : live.status],
    Icon: ICON[live.status],
    age: relativeAge(liveAge(live, now), lang),
    lang,
    t: t.live,
  };
};

const LiveDot: React.FC<{ color: string }> = ({ color }) => (
  <span className="relative flex size-2 shrink-0" aria-hidden="true">
    <span className={`absolute inset-0 rounded-full opacity-75 motion-safe:animate-ping ${color}`} />
    <span className={`relative size-2 rounded-full ${color}`} />
  </span>
);

export const TokensFullTag: React.FC<{ today?: boolean }> = ({ today = false }) => {
  const { t } = useI18n();
  return (
    <span className={`${BADGE} ${TONE.danger.badge}`}>
      <Ticket className="w-3 h-3" aria-hidden="true" />
      {today ? t.live.tokensFullToday : t.live.tokensFull}
    </span>
  );
};

export const LiveBadge: React.FC<{ live: Live; className?: string }> = ({ live, className = "" }) => {
  const { pulsing, tone, Icon, t } = useLiveView(live);
  return (
    <span className={`${BADGE} ${tone.badge} ${className}`}>
      {pulsing ? <LiveDot color={tone.dot} /> : <Icon className="w-3 h-3" aria-hidden="true" />}
      {t.short[live.status]}
      {pulsing && <span className="sr-only">{t.liveUpdate}</span>}
    </span>
  );
};

export const LiveStrip: React.FC<{ live: Live }> = ({ live }) => {
  const { stale, tone, Icon, age, lang, t } = useLiveView(live);
  const token = live.status === "arrived" && !stale && live.currentToken !== null;

  return (
    <div className={`flex flex-col gap-1 rounded-xl border px-3 py-2 text-xs ${tone.panel}`}>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {stale ? (
          <span className="flex items-center gap-1.5 text-muted font-medium">
            <Icon className={`w-3.5 h-3.5 shrink-0 ${tone.icon}`} aria-hidden="true" />
            {liveHeadline(live, true, lang)}
          </span>
        ) : (
          <>
            {live.status === "late" && live.expectedAt && (
              <span className="flex items-center gap-1.5 font-bold text-warning-strong">
                <Hourglass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {t.expected(formatTime(live.expectedAt, lang))}
              </span>
            )}
            {token && (
              <span className="flex items-center gap-1.5 font-bold text-success-strong">
                <Ticket className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {t.servingTokenNumber(live.currentToken!)}
              </span>
            )}
          </>
        )}
        {live.tokensFull && <TokensFullTag />}
        <span className={`flex items-center gap-1 text-[11px] ${stale ? "text-subtle" : "text-muted"}`}>
          <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
          {stale ? t.lastUpdate(age) : t.updated(age)}
        </span>
      </div>
      {live.note && (
        <p className={`flex items-start gap-1.5 ${stale ? "text-subtle" : "text-ink"}`}>
          <MessageSquareText className="w-3.5 h-3.5 shrink-0 mt-px text-muted" aria-hidden="true" />
          <span className="line-clamp-2">{live.note}</span>
        </p>
      )}
    </div>
  );
};

export const LiveStatus: React.FC<{ live: Live; place?: string }> = ({ live, place }) => {
  const { stale, pulsing, tone, Icon, age, lang, t } = useLiveView(live);
  const token = live.status === "arrived" && !stale && live.currentToken !== null;

  return (
    <div className={`${PANEL} flex flex-col gap-2 ${tone.panel}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col min-w-0">
          <span className={`flex items-center gap-1.5 text-sm font-bold ${stale ? "text-muted" : "text-ink"}`}>
            <Icon className={`w-4 h-4 shrink-0 ${tone.icon}`} aria-hidden="true" />
            {liveHeadline(live, stale, lang)}
          </span>
          {place && <span className="text-[11px] text-muted font-medium pl-5.5 truncate">{t.atPlace(place)}</span>}
        </div>
        {pulsing && (
          <span className={`${BADGE} uppercase tracking-wider shrink-0 ${tone.badge}`}>
            <LiveDot color={tone.dot} />
            {t.badge}
          </span>
        )}
      </div>
      {(token || live.tokensFull) && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {token && (
            <span className="flex items-center gap-1.5 font-bold text-success-strong">
              <Ticket className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {t.servingTokenNumber(live.currentToken!)}
            </span>
          )}
          {live.tokensFull && <TokensFullTag today />}
        </div>
      )}
      {live.note && (
        <p className={`flex items-start gap-1.5 text-xs ${stale ? "text-muted" : "text-ink"}`}>
          <MessageSquareText className="w-3.5 h-3.5 shrink-0 mt-px text-muted" aria-hidden="true" />
          <span>{live.note}</span>
        </p>
      )}
      <span className={`flex items-center gap-1 text-[11px] ${stale ? "text-subtle" : "text-muted"}`}>
        <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
        {stale ? t.lastUpdateStale(age) : t.updatedByChamber(age)}
      </span>
    </div>
  );
};
