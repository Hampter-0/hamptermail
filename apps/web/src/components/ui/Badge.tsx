import type { ComponentProps } from "react";
import { cn } from "../../lib/cn.js";

const tones = {
  neutral: "border-border bg-panel-raised text-text-muted",
  accent: "border-accent/40 bg-accent/15 text-accent-soft",
  success: "border-success/40 bg-success/15 text-success",
  danger: "border-danger/40 bg-danger/15 text-danger",
};

export type BadgeTone = keyof typeof tones;

type BadgeProps = ComponentProps<"span"> & {
  tone?: BadgeTone;
};

export function Badge({ tone = "neutral", className, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
