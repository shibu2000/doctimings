"use client";

import React from "react";
import type { StatEventType } from "@/types";
import { trackEvent } from "@/lib/api";

interface TrackedLinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  event: StatEventType;
  establishmentId: string;
  doctorId?: string;
}

export const TrackedLink: React.FC<TrackedLinkProps> = ({ event, establishmentId, doctorId, onClick, children, ...props }) => (
  <a
    {...props}
    onClick={(e) => {
      trackEvent(event, establishmentId, doctorId);
      onClick?.(e);
    }}
  >
    {children}
  </a>
);
