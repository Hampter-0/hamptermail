import type { Message } from "@hamptermail/shared";
import { useEffect, useRef } from "react";
import { useChangeFlags } from "../hooks/useChangeFlags.js";
import type { MessageLocation } from "../mail.api.js";
import { AttachmentList } from "./AttachmentList.js";
import { MessageBody } from "./MessageBody.js";
import { MessageHeader } from "./MessageHeader.js";
import { MessageToolbar } from "./MessageToolbar.js";

interface MessageViewProps {
  location: MessageLocation;
  message: Message;
  onClose: () => void;
}

export function MessageView({ location, message, onClose }: MessageViewProps) {
  const { mutate: changeFlags } = useChangeFlags(location);
  // Only when it opens, or "Mark as unread" would be undone right away.
  const wasOpened = useRef(false);

  useEffect(() => {
    if (wasOpened.current) {
      return;
    }
    wasOpened.current = true;
    if (!message.seen) {
      changeFlags({ seen: true });
    }
  }, [message.seen, changeFlags]);

  return (
    <article>
      <MessageToolbar
        isStarred={message.flagged}
        onClose={onClose}
        onStar={(flagged) => {
          changeFlags({ flagged });
        }}
        onMarkUnread={() => {
          changeFlags({ seen: false });
          onClose();
        }}
      />
      <div className="space-y-6 px-5 py-6 md:px-8">
        <MessageHeader message={message} />
        <AttachmentList location={location} attachments={message.attachments} />
        <MessageBody message={message} />
        {message.truncated && (
          <p className="text-sm text-text-muted">This message is too long to show completely.</p>
        )}
      </div>
    </article>
  );
}
