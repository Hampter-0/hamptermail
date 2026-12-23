import type { MessageFilter } from "@hamptermail/shared";
import { cn } from "../../../lib/cn.js";

const filters: { value: MessageFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "flagged", label: "Starred" },
];

interface MessageFiltersProps {
  value: MessageFilter;
  onChange: (value: MessageFilter) => void;
}

export function MessageFilters({ value, onChange }: MessageFiltersProps) {
  return (
    <div role="group" aria-label="Filter" className="flex gap-1">
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          aria-pressed={filter.value === value}
          onClick={() => {
            onChange(filter.value);
          }}
          className={cn(
            "cursor-pointer rounded-md px-2.5 py-1 text-xs text-text-muted transition-colors hover:bg-white/5 hover:text-text",
            filter.value === value && "bg-white/8 text-text",
          )}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
