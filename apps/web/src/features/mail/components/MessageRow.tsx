import type { MessageSummary } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { Paperclip, Reply, Star } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { formatShortDate, namesOf, subjectLabel } from "../format.js";

interface MessageRowProps {
  message: MessageSummary;
  isOpen: boolean;
  // In Sent and Drafts you want to know who it went to.
  showRecipients: boolean;
}

function people({ from, to }: MessageSummary, showRecipients: boolean) {
  if (showRecipients) {
    return `To: ${namesOf(to)}`;
  }
  return namesOf(from);
}

export function MessageRow({ message, isOpen, showRecipients }: MessageRowProps) {
  const isUnread = !message.seen;
  return (
    <li>
      <Link
        from="/mail/$mailboxId"
        to="."
        search={(previous) => ({ ...previous, message: message.uid })}
        // Hovering a row shouldn't fetch anything.
        preload={false}
        aria-current={isOpen}
        className={cn(
          "relative block space-y-1 py-2.5 pr-4 pl-7 transition-colors hover:bg-white/5",
          isOpen && "bg-white/8 hover:bg-white/8",
        )}
      >
        {isUnread && (
          <span className="absolute top-4 left-2.5 size-2 rounded-full bg-accent">
            <span className="sr-only">Unread</span>
          </span>
        )}
        <span className="flex items-baseline gap-3 text-sm">
          <span className={cn("truncate text-text/80", isUnread && "font-semibold text-text")}>
            {people(message, showRecipients)}
          </span>
          <time dateTime={message.date} className="ml-auto shrink-0 text-xs text-text-muted">
            {formatShortDate(message.date)}
          </time>
        </span>
        <span className="flex items-center gap-2 text-sm text-text-muted [&_svg]:size-3.5 [&_svg]:shrink-0">
          <span className={cn("mr-auto truncate", isUnread && "text-text")}>
            {subjectLabel(message.subject)}
          </span>
          {message.answered && <Reply aria-label="Answered" />}
          {message.hasAttachments && <Paperclip aria-label="Has attachments" />}
          {message.flagged && (
            <Star aria-label="Starred" className="fill-accent-soft text-accent-soft" />
          )}
        </span>
      </Link>
    </li>
  );
}
