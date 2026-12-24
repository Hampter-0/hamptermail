import type { ConversationMessage } from "@hamptermail/shared";
import { ChevronDown, ChevronRight, Paperclip } from "lucide-react";
import { useState } from "react";
import { formatShortDate, namesOf } from "../format.js";
import { ConversationMessageBody } from "./ConversationMessageBody.js";

interface ConversationItemProps {
  mailboxId: string;
  message: ConversationMessage;
  onOpen: () => void;
}

export function ConversationItem({ mailboxId, message, onOpen }: ConversationItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { folder, uid, from, to, date, hasAttachments } = message;
  let icon = <ChevronRight />;
  if (isExpanded) {
    icon = <ChevronDown />;
  }

  return (
    <li>
      <button
        type="button"
        aria-expanded={isExpanded}
        onClick={() => {
          if (!isExpanded) {
            onOpen();
          }
          setIsExpanded(!isExpanded);
        }}
        className="flex w-full cursor-pointer items-center gap-2 px-3 py-2.5 text-left text-sm [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-text-muted"
      >
        {icon}
        <span className="truncate">{namesOf(from)}</span>
        <span className="mr-auto truncate text-text-muted">to {namesOf(to)}</span>
        {hasAttachments && <Paperclip aria-label="Has attachments" />}
        <time dateTime={date} className="shrink-0 text-xs text-text-muted">
          {formatShortDate(date)}
        </time>
      </button>
      {isExpanded && <ConversationMessageBody location={{ mailboxId, folder, uid }} />}
    </li>
  );
}
