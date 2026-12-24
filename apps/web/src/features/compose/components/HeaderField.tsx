import type { ComponentProps } from "react";

type HeaderFieldProps = Omit<ComponentProps<"input">, "onChange" | "className"> & {
  label: string;
  value: string;
  onChange: (value: string) => void;
};

export function HeaderField({ label, onChange, ...props }: HeaderFieldProps) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-14 shrink-0 text-text-muted">{label}</span>
      <input
        type="text"
        autoComplete="off"
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="min-w-0 flex-1 bg-transparent py-2.5 text-text outline-none"
        {...props}
      />
    </label>
  );
}
