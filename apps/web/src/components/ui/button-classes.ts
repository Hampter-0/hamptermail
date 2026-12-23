import { cn } from "../../lib/cn.js";

const variants = {
  primary:
    "border border-white/10 bg-accent text-white shadow-sm shadow-accent-deep/40 hover:bg-accent/90 active:bg-accent-strong",
  secondary:
    "border border-border bg-panel-raised text-text hover:border-text-muted/30 hover:bg-border/70",
  ghost: "text-text-muted hover:bg-panel-raised hover:text-text",
  danger: "bg-danger text-white hover:bg-danger/85",
};

const sizes = {
  sm: "h-8 gap-1.5 px-3 text-sm",
  md: "h-10 gap-2 px-4 text-sm",
  lg: "h-12 gap-2 px-6 text-base",
  icon: "size-9",
};

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export interface ButtonStyle {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

// Shared by Button and ButtonLink, so a link that looks like a button also hovers like one.
export function buttonClasses(
  { variant = "primary", size = "md" }: ButtonStyle,
  className?: string,
) {
  return cn(
    "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4",
    variants[variant],
    sizes[size],
    className,
  );
}
