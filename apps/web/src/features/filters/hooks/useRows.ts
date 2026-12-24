import { useState } from "react";

interface Row<T> {
  key: number;
  start: T;
}

// A list in a form that can grow and shrink. The fields themselves hold the values.
export function useRows<T>(initial: T[], empty: T) {
  const [rows, setRows] = useState<Row<T>[]>(() => initial.map((start, key) => ({ key, start })));

  return {
    rows,
    add: () => {
      setRows((current) => [...current, { key: (current.at(-1)?.key ?? 0) + 1, start: empty }]);
    },
    remove: (key: number) => {
      setRows((current) => current.filter((row) => row.key !== key));
    },
  };
}
