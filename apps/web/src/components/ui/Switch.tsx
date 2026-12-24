import { useId, type ComponentProps } from "react";
import { cn } from "../../lib/cn.js";

type SwitchProps = Omit<ComponentProps<"input">, "type"> & {
  label: string;
  hint?: string;
  // Only for screen readers, when the place already makes it clear.
  hideLabel?: boolean;
};

// A real checkbox underneath, so forms and screen readers need nothing special.
export function Switch({ label, hint, hideLabel, ...props }: SwitchProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className={cn("cursor-pointer text-sm", hideLabel && "sr-only")}>
          {label}
        </label>
        {hint && <p className="text-xs text-text-muted">{hint}</p>}
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="relative h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full disabled:opacity-50 bg-white/15 transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-accent checked:before:translate-x-4 focus-visible:ring-3 focus-visible:ring-accent/30 focus-visible:outline-none"
        {...props}
      />
    </div>
  );
}
