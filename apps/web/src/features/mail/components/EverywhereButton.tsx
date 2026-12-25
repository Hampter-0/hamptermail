import { cn } from "../../../lib/cn.js";

interface EverywhereButtonProps {
  isOn: boolean;
  onClick: () => void;
}

export function EverywhereButton({ isOn, onClick }: EverywhereButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onClick}
      className={cn(
        "cursor-pointer rounded-md px-2.5 py-1 text-xs text-text-muted transition-colors hover:bg-white/5 hover:text-text",
        isOn && "bg-accent/20 text-accent-soft hover:text-accent-soft",
      )}
    >
      All folders
    </button>
  );
}
