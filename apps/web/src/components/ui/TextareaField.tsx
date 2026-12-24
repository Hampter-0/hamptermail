import { useId, type ComponentProps } from "react";
import { cn } from "../../lib/cn.js";
import { Label } from "./Label.js";

type TextareaFieldProps = ComponentProps<"textarea"> & { label: string; error?: string };

export function TextareaField({ label, error, className, ...props }: TextareaFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <textarea
        id={id}
        rows={7}
        aria-invalid={error !== undefined}
        aria-describedby={error && errorId}
        className={cn(
          "w-full rounded-lg border border-border bg-panel-raised px-3.5 py-2.5 text-sm text-text transition-colors placeholder:text-text-muted/70 hover:border-text-muted/40 focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent/20 focus-visible:outline-none aria-invalid:border-danger",
          className,
        )}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
