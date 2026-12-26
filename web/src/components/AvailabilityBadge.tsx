"use client";

import React from "react";
import type { AvailabilityStatus } from "@/types";
import { useI18n } from "@/i18n/client";
import { BADGE, TONE, type ToneClasses } from "@/lib/tone";

export const STATUS_TONE: Record<AvailabilityStatus, ToneClasses> = {
  available: TONE.success,
  cancelled: TONE.danger,
  not_today: TONE.neutral,
  no_schedule: TONE.muted,
};

interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  className?: string;
}

export const AvailabilityBadge: React.FC<AvailabilityBadgeProps> = ({ status, className = "" }) => {
  const { t } = useI18n();
  return (
    <span className={`${BADGE} ${STATUS_TONE[status].badge} ${className}`}>
      <span className={`size-2 rounded-full shrink-0 ${STATUS_TONE[status].dot}`} aria-hidden="true" />
      {t.status[status]}
    </span>
  );
};
