import type { MailboxRights, Message } from "@hamptermail/shared";
import { useEffect, useRef } from "react";
import type { MailActions } from "../hooks/useMailActions.js";
import type { MessageLocation } from "../mail.api.js";
import type { ComposeKind } from "../mail-search.js";
import { AttachmentList } from "./AttachmentList.js";
import { ConversationPanel } from "./ConversationPanel.js";
import { MessageBody } from "./MessageBody.js";
import { MessageHeader } from "./MessageHeader.js";
import { MessageToolbar } from "./MessageToolbar.js";

export interface MessageViewProps {
  location: MessageLocation;
  message: Message;
  actions: MailActions;
  rights: MailboxRights;
  onCompose: (kind: ComposeKind) => void;
  onClose: () => void;
}

export function MessageView(props: MessageViewProps) {
  const { location, message, actions } = props;
  // Only when it opens, or "Mark as unread" would be undone right away.
  const wasOpened = useRef(false);

  useEffect(() => {
    if (wasOpened.current) {
      return;
    }
    wasOpened.current = true;
    if (!message.seen) {
      actions.changeFlags([location.uid], { seen: true });
    }
  }, [message.seen, actions, location.uid]);

  return (
    <article>
      <MessageToolbar {...props} />
      <div className="space-y-6 px-5 py-6 md:px-8">
        <MessageHeader message={message} />
        <AttachmentList location={location} attachments={message.attachments} />
        <MessageBody message={message} />
        {message.truncated && (
          <p className="text-sm text-text-muted">This message is too long to show completely.</p>
        )}
        <ConversationPanel location={location} actions={actions} />
      </div>
    </article>
  );
}
