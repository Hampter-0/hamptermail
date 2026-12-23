import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { Input } from "./Input.js";
import { Label } from "./Label.js";

type FormFieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
  hint?: string;
  // Next to the label, such as a "Forgot password?" link.
  labelAction?: ReactNode;
};

export function FormField({ label, error, hint, labelAction, ...props }: FormFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <Label htmlFor={id}>{label}</Label>
        {labelAction}
      </div>
      <Input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={message && messageId}
        {...props}
      />
      {message && (
        <p
          id={messageId}
          className={cn("text-sm text-text-muted", error !== undefined && "text-danger")}
        >
          {message}
        </p>
      )}
    </div>
  );
}
