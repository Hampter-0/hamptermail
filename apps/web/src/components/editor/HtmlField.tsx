import { useState, type ReactNode } from "react";
import { cn } from "../../lib/cn.js";
import { TextEditor } from "./TextEditor.js";

interface HtmlFieldProps {
  label: string;
  name: string;
  defaultValue: string;
  hint?: ReactNode;
  error?: string;
}

// The editor as a normal form field.
export function HtmlField({ label, name, defaultValue, hint, error }: HtmlFieldProps) {
  const [html, setHtml] = useState(defaultValue);
  const message = error ?? hint;
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-text/90">{label}</p>
      <div className="rounded-lg border border-border bg-panel-raised px-3.5 pt-1 pb-3 focus-within:border-accent">
        <TextEditor label={label} startHtml={defaultValue} autoFocus={false} onChange={setHtml} />
      </div>
      <input type="hidden" name={name} value={html} />
      {message && (
        <div className={cn("text-sm text-text-muted", error !== undefined && "text-danger")}>
          {message}
        </div>
      )}
    </div>
  );
}
