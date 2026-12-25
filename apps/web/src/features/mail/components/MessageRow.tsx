import type { MessageSummary } from "@hamptermail/shared";
import { Link, linkOptions, type LinkProps } from "@tanstack/react-router";
import { useEffect, useRef, type DragEvent, type ReactNode } from "react";
import { Clock, Paperclip, Reply, Star } from "lucide-react";
import { cn } from "../../../lib/cn.js";
import { formatSendTime } from "../../schedule/send-times.js";
import { formatShortDate, namesOf, subjectLabel } from "../format.js";

interface MessageRowProps {
  message: MessageSummary;
  isOpen: boolean;
  isSelected?: boolean;
  // Missing when you can't tick it.
  onToggle?: (withShift: boolean) => void;
  // When this draft goes out by itself.
  sendAt?: string;
  // For lists with messages from several places: which one, and how to open it there.
  origin?: string;
  link?: LinkProps;
  // Missing when you can't move messages.
  onDragStart?: (event: DragEvent) => void;
  // In Sent and Drafts you want to know who it went to.
  showRecipients: boolean;
  // An earlier message in an opened conversation.
  isOlder?: boolean;
  // Opens the rest of the conversation.
  toggle?: ReactNode;
}

function people({ from, to }: MessageSummary, showRecipients: boolean) {
  if (showRecipients) {
    return `To: ${namesOf(to)}`;
  }
  return namesOf(from);
}

export function MessageRow({
  message,
  isOpen,
  isSelected = false,
  onToggle,
  sendAt,
  origin,
  link,
  onDragStart,
  showRecipients,
  isOlder = false,
  toggle,
}: MessageRowProps) {
  const isUnread = !message.seen;
  const row = useRef<HTMLLIElement>(null);

  // With the keyboard you can walk out of view.
  useEffect(() => {
    if (isOpen) {
      row.current?.scrollIntoView({ block: "nearest" });
    }
  }, [isOpen]);

  const target =
    link ??
    linkOptions({
      from: "/mail/$mailboxId",
      to: ".",
      search: (previous) => ({ ...previous, message: message.uid, compose: undefined }),
    });
  return (
    <li
      ref={row}
      className={cn(
        "relative transition-colors hover:bg-white/5",
        isOlder &&
          "before:absolute before:inset-y-0 before:left-0 before:w-0.5 before:bg-accent/50",
        isSelected && "bg-accent/10 hover:bg-accent/10",
        isOpen && "bg-white/8 hover:bg-white/8",
      )}
    >
      {onToggle && (
        <input
          type="checkbox"
          aria-label={`Select ${subjectLabel(message.subject)}`}
          checked={isSelected}
          onChange={(event) => {
            onToggle("shiftKey" in event.nativeEvent && event.nativeEvent.shiftKey === true);
          }}
          className="absolute top-3.5 left-3.5 z-1 size-4 cursor-pointer accent-accent"
        />
      )}
      <Link
        {...target}
        // Hovering a row shouldn't fetch anything.
        preload={false}
        aria-current={isOpen}
        draggable={onDragStart !== undefined}
        onDragStart={onDragStart}
        className="block space-y-1 py-2.5 pr-4 pl-11"
      >
        {isUnread && (
          <span className="absolute top-9 left-4.5 size-2 rounded-full bg-accent">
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
        <span
          className={cn(
            "flex items-center gap-2 text-sm text-text-muted [&_svg]:size-3.5 [&_svg]:shrink-0",
            toggle && "pr-12",
          )}
        >
          <span className={cn("mr-auto truncate", isUnread && "text-text")}>
            {subjectLabel(message.subject)}
          </span>
          {origin && (
            <span className="max-w-32 shrink-0 truncate rounded bg-white/8 px-1.5 text-xs">
              {origin}
            </span>
          )}
          {sendAt && (
            <Clock aria-label={`Goes out ${formatSendTime(sendAt)}`} className="text-accent-soft" />
          )}
          {message.answered && <Reply aria-label="Answered" />}
          {message.hasAttachments && <Paperclip aria-label="Has attachments" />}
          {message.flagged && (
            <Star aria-label="Starred" className="fill-accent-soft text-accent-soft" />
          )}
        </span>
      </Link>
      {toggle && <div className="absolute right-4 bottom-2.5">{toggle}</div>}
    </li>
  );
}
