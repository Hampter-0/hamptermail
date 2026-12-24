import { MessagesSquare } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { cn } from "../../../lib/cn.js";

interface GroupingButtonProps {
  isGrouped: boolean;
  onClick: () => void;
}

export function GroupingButton({ isGrouped, onClick }: GroupingButtonProps) {
  return (
    <IconButton
      label="Group conversations"
      icon={<MessagesSquare />}
      aria-pressed={isGrouped}
      onClick={onClick}
      className={cn("size-7", isGrouped && "text-accent-soft")}
    />
  );
}
