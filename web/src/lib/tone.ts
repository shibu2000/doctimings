export type Tone = "success" | "warning" | "danger" | "neutral" | "muted";

export interface ToneClasses {
  badge: string;
  panel: string;
  icon: string;
  dot: string;
}

export const TONE: Record<Tone, ToneClasses> = {
  success: {
    badge: "bg-success-soft text-success-strong border-success/30",
    panel: "bg-success-soft/50 border-success/30",
    icon: "text-success-strong",
    dot: "bg-success",
  },
  warning: {
    badge: "bg-warning-soft text-warning-strong border-warning/30",
    panel: "bg-warning-soft/50 border-warning/30",
    icon: "text-warning-strong",
    dot: "bg-warning",
  },
  danger: {
    badge: "bg-danger-soft text-danger-strong border-danger/30",
    panel: "bg-danger-soft/50 border-danger/30",
    icon: "text-danger-strong",
    dot: "bg-danger",
  },
  neutral: {
    badge: "bg-canvas text-muted border-border",
    panel: "bg-canvas border-border",
    icon: "text-muted",
    dot: "bg-subtle",
  },
  muted: {
    badge: "bg-surface text-muted border-border border-dashed",
    panel: "bg-canvas border-border border-dashed",
    icon: "text-subtle",
    dot: "bg-border",
  },
};

export const BADGE = "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap";
export const PANEL = "rounded-xl border p-3.5";
