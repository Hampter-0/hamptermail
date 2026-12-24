import type { ReactNode } from "react";
import { cn } from "../../lib/cn.js";

interface ListRowProps {
  title: string;
  description: string;
  // Shows all of the description, over more lines if needed.
  wrap?: boolean;
  // In front of the text, such as a picture.
  icon?: ReactNode;
  badges?: ReactNode;
  actions?: ReactNode;
}

export function ListRow({ title, description, wrap, icon, badges, actions }: ListRowProps) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 first:pt-0 last:pb-0">
      {icon}
      <div className={cn("mr-auto min-w-0", wrap && "flex-1 basis-60")}>
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm">{title}</p>
          {badges}
        </div>
        <p
          className={cn(
            "truncate text-xs text-text-muted",
            wrap && "whitespace-normal break-words",
          )}
        >
          {description}
        </p>
      </div>
      <div className="flex gap-1">{actions}</div>
    </li>
  );
}
