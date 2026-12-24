import type { ReactNode } from "react";

interface AccountRowProps {
  label: string;
  value: string;
  action: ReactNode;
}

export function AccountRow({ label, value, action }: AccountRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-xs text-text-muted">{label}</p>
        <p className="truncate text-sm">{value}</p>
      </div>
      {action}
    </div>
  );
}
