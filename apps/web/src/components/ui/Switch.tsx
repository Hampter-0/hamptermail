import { useId, type ComponentProps } from "react";

type SwitchProps = Omit<ComponentProps<"input">, "type"> & { label: string; hint?: string };

// A real checkbox underneath, so forms and screen readers need nothing special.
export function Switch({ label, hint, ...props }: SwitchProps) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={id} className="cursor-pointer text-sm">
          {label}
        </label>
        {hint && <p className="text-xs text-text-muted">{hint}</p>}
      </div>
      <input
        id={id}
        type="checkbox"
        role="switch"
        className="relative h-5 w-9 shrink-0 cursor-pointer appearance-none rounded-full bg-white/15 transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-4 before:rounded-full before:bg-white before:transition-transform checked:bg-accent checked:before:translate-x-4 focus-visible:ring-3 focus-visible:ring-accent/30 focus-visible:outline-none"
        {...props}
      />
    </div>
  );
}
