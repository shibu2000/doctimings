type ButtonVariant = "primary" | "secondary" | "ghost" | "subtle" | "soft" | "inverse" | "inverseOutline" | "inverseGhost";
type ButtonSize = "md" | "sm" | "icon";

const BUTTON_BASE =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap select-none cursor-pointer transition-[color,background-color,border-color,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100";

const BUTTON_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-primary text-white shadow-xs hover:bg-primary-dark",
  secondary: "bg-surface text-ink border border-border hover:bg-canvas hover:border-subtle",
  ghost: "text-primary-dark hover:bg-primary-tint",
  subtle: "text-muted hover:text-ink hover:bg-canvas",
  soft: "bg-primary-tint text-primary-dark border border-primary-soft hover:bg-primary-soft",
  inverse: "bg-surface text-primary-dark hover:bg-primary-soft focus-visible:outline-white",
  inverseOutline: "border border-white/30 text-white hover:bg-white/10 focus-visible:outline-white",
  inverseGhost: "text-white/70 hover:text-white hover:bg-white/10 focus-visible:outline-white",
};

const BUTTON_SIZE: Record<ButtonSize, string> = {
  md: "min-h-11 px-4 text-sm",
  sm: "min-h-11 sm:min-h-9 px-3 text-xs",
  icon: "size-11 sm:size-9 shrink-0",
};

export const button = (variant: ButtonVariant = "primary", size: ButtonSize = "md", extra = "") =>
  `${BUTTON_BASE} ${BUTTON_VARIANT[variant]} ${BUTTON_SIZE[size]} ${extra}`.trim();

export const chip = (selected: boolean, extra = "") =>
  `inline-flex items-center justify-center gap-1.5 min-h-11 sm:min-h-9 px-3.5 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
    selected ? "bg-primary border-primary text-white shadow-xs" : "bg-surface border-border text-ink hover:bg-canvas hover:border-subtle"
  } ${extra}`.trim();

export const FIELD =
  "w-full bg-surface text-ink border border-border rounded-xl text-base sm:text-sm placeholder:text-subtle transition-colors focus:outline-none focus:border-primary focus:ring-4 focus:ring-primary/15";
