import type { MailboxRights, Message } from "@hamptermail/shared";
import { useState } from "react";
import { InvitationCard } from "../../invitations/components/InvitationCard.js";
import { ScheduledBanner } from "../../schedule/components/ScheduledBanner.js";
import { useScheduled } from "../../schedule/hooks/useScheduled.js";
import { useFolders } from "../hooks/useFolders.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { useMarkRead } from "../hooks/useMarkRead.js";
import type { MessageLocation } from "../mail.api.js";
import type { ComposeKind } from "../mail-search.js";
import { AttachmentList } from "./AttachmentList.js";
import { ConversationPanel } from "./ConversationPanel.js";
import { MessageBody } from "./MessageBody.js";
import { MessageHeader } from "./MessageHeader.js";
import { MessageToolbar } from "./MessageToolbar.js";
import { SenderWarnings } from "./SenderWarnings.js";
import { UnsubscribeButton } from "./UnsubscribeButton.js";

export interface MessageViewProps {
  location: MessageLocation;
  message: Message;
  actions: MailActions;
  rights: MailboxRights;
  onCompose: (kind: ComposeKind) => void;
  onClose: () => void;
}

export function MessageView(props: MessageViewProps) {
  const [showsImages, setShowsImages] = useState(false);
  const { location, message, actions, rights } = props;
  const { data: folders = [] } = useFolders(location.mailboxId);
  const isDraft = folders.find(({ path }) => path === location.folder)?.role === "drafts";
  const scheduled = useScheduled(location.mailboxId, isDraft).find(
    ({ draftUid }) => isDraft && draftUid === location.uid,
  );
  useMarkRead(!message.seen, () => {
    actions.changeFlags([location.uid], { seen: true });
  });

  return (
    <article>
      <MessageToolbar {...props} showsImages={showsImages} />
      <div className="space-y-6 px-5 py-6 md:px-8">
        <MessageHeader message={message} />
        {rights.canSend && (
          <UnsubscribeButton location={location} message={message} actions={actions} />
        )}
        <SenderWarnings message={message} />
        {scheduled && (
          <ScheduledBanner
            mailboxId={location.mailboxId}
            scheduled={scheduled}
            canSend={rights.canSend}
          />
        )}
        {message.invitation && (
          <InvitationCard
            location={location}
            invitation={message.invitation}
            canSend={rights.canSend}
          />
        )}
        <AttachmentList location={location} attachments={message.attachments} />
        <MessageBody
          message={message}
          onShowImages={() => {
            setShowsImages(true);
          }}
        />
        {message.truncated && (
          <p className="text-sm text-text-muted">This message is too long to show completely.</p>
        )}
        <ConversationPanel location={location} actions={actions} />
      </div>
    </article>
  );
}
