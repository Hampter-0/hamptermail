interface HeaderFieldProps {
  label: string;
  value: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}

export function HeaderField({ label, value, autoFocus, onChange }: HeaderFieldProps) {
  return (
    <label className="flex items-center gap-3">
      <span className="w-14 shrink-0 text-text-muted">{label}</span>
      <input
        type="text"
        value={value}
        autoFocus={autoFocus}
        autoComplete="off"
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="min-w-0 flex-1 bg-transparent py-2.5 text-text outline-none"
      />
    </label>
  );
}
