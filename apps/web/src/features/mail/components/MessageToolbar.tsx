import { ArrowLeft, MailOpen, Star } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { cn } from "../../../lib/cn.js";

interface MessageToolbarProps {
  isStarred: boolean;
  onClose: () => void;
  onStar: (starred: boolean) => void;
  onMarkUnread: () => void;
}

export function MessageToolbar({ isStarred, onClose, onStar, onMarkUnread }: MessageToolbarProps) {
  return (
    <div className="flex items-center gap-1 border-b border-border px-3 py-1.5 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        aria-label="Back to the list"
        className="lg:hidden"
        onClick={onClose}
      >
        <ArrowLeft />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Star"
        aria-pressed={isStarred}
        onClick={() => {
          onStar(!isStarred);
        }}
      >
        <Star className={cn(isStarred && "fill-accent-soft text-accent-soft")} />
      </Button>
      <Button variant="ghost" size="sm" onClick={onMarkUnread}>
        <MailOpen /> Mark as unread
      </Button>
    </div>
  );
}
