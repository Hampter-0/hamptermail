import type { ReactNode } from "react";

interface SelectionBarProps {
  count: number;
  isAll: boolean;
  onToggleAll: () => void;
  children: ReactNode;
}

export function SelectionBar({ count, isAll, onToggleAll, children }: SelectionBarProps) {
  return (
    <div
      role="toolbar"
      aria-label="Selected messages"
      className="sticky top-0 z-10 flex h-12 items-center border-b border-border bg-panel-raised pr-2 pl-3.5"
    >
      <input
        type="checkbox"
        aria-label="Select all"
        checked={isAll}
        onChange={onToggleAll}
        className="size-4 cursor-pointer accent-accent"
      />
      <span className="mr-auto pl-3 text-sm whitespace-nowrap">{count} selected</span>
      {children}
    </div>
  );
}
