import type { ReactNode } from "react";

interface ListProps {
  label: string;
  empty: ReactNode;
  children: ReactNode[];
}

export function List({ label, empty, children }: ListProps) {
  if (children.length === 0) {
    return <p className="text-sm text-text-muted">{empty}</p>;
  }
  return (
    <ul aria-label={label} className="divide-y divide-border">
      {children}
    </ul>
  );
}
