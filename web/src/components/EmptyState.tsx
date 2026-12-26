import React from "react";

type EmptyTone = "primary" | "success" | "danger";

const ICON_TONE: Record<EmptyTone, string> = {
  primary: "bg-primary-tint text-primary",
  success: "bg-success-soft text-success-strong",
  danger: "bg-danger-soft text-danger-strong",
};

interface EmptyStateProps {
  icon: React.ElementType;
  title: string;
  tone?: EmptyTone;
  role?: "alert" | "status";
  children?: React.ReactNode;
  actions?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, tone = "primary", role, children, actions }) => (
  <div role={role} className="bg-surface rounded-2xl border border-border px-4 py-10 sm:p-12 text-center flex flex-col items-center gap-3">
    <span className={`size-14 rounded-2xl flex items-center justify-center ${ICON_TONE[tone]}`}>
      <Icon className="size-7" aria-hidden="true" />
    </span>
    <h3 className="text-base sm:text-lg font-bold text-ink text-balance">{title}</h3>
    {children && <div className="text-sm text-muted max-w-md text-pretty flex flex-col items-center gap-3">{children}</div>}
    {actions && <div className="flex flex-wrap justify-center items-center gap-2 mt-2">{actions}</div>}
  </div>
);
