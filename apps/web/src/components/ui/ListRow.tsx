import type { ReactNode } from "react";

interface ListRowProps {
  title: string;
  description: string;
  badges?: ReactNode;
  actions?: ReactNode;
}

export function ListRow({ title, description, badges, actions }: ListRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
      <div className="mr-auto min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm">{title}</p>
          {badges}
        </div>
        <p className="truncate text-xs text-text-muted">{description}</p>
      </div>
      <div className="flex gap-1">{actions}</div>
    </li>
  );
}
