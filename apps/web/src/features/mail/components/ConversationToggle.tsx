import { ChevronDown, ChevronRight } from "lucide-react";

interface ConversationToggleProps {
  count: number;
  isExpanded: boolean;
  onClick: () => void;
}

export function ConversationToggle({ count, isExpanded, onClick }: ConversationToggleProps) {
  let icon = <ChevronRight />;
  if (isExpanded) {
    icon = <ChevronDown />;
  }
  return (
    <button
      type="button"
      aria-expanded={isExpanded}
      aria-label={`${String(count)} messages in this conversation`}
      onClick={onClick}
      className="relative z-1 flex shrink-0 cursor-pointer items-center gap-0.5 rounded-md bg-white/8 py-0.5 pr-1.5 pl-0.5 text-xs text-text-muted transition-colors hover:text-text [&_svg]:size-3.5"
    >
      {icon}
      {count}
    </button>
  );
}
