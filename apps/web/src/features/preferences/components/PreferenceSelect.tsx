import { Select } from "../../../components/ui/Select.js";

interface PreferenceSelectProps<T extends string> {
  label: string;
  hint?: string;
  value: T;
  // What each value is called.
  options: Record<T, string>;
  onChange: (value: T) => void;
}

export function PreferenceSelect<T extends string>({
  options,
  onChange,
  ...props
}: PreferenceSelectProps<T>) {
  const values = Object.keys(options) as T[];
  return (
    <Select
      {...props}
      options={values.map((value) => ({ value, label: options[value] }))}
      onChange={(event) => {
        const chosen = values.find((value) => value === event.target.value);
        if (chosen) {
          onChange(chosen);
        }
      }}
    />
  );
}
