import type { ReactNode } from "react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { cn } from "../../../lib/cn.js";

interface FormatButtonProps {
  label: string;
  icon: ReactNode;
  isActive: boolean;
  onClick: () => void;
}

export function FormatButton({ label, icon, isActive, onClick }: FormatButtonProps) {
  return (
    <IconButton
      label={label}
      icon={icon}
      aria-pressed={isActive}
      // Keeps the text selected while you click.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
      onClick={onClick}
      className={cn("size-8", isActive && "bg-panel-raised text-accent-soft")}
    />
  );
}
