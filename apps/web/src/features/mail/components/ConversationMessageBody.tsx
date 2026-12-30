import { InvitationCard } from "../../invitations/components/InvitationCard.js";
import { useMessage } from "../hooks/useMessage.js";
import type { MessageLocation } from "../mail.api.js";
import { AttachmentList } from "./AttachmentList.js";
import { MailProblem } from "./MailProblem.js";
import { MessageBody } from "./MessageBody.js";

export function ConversationMessageBody({ location }: { location: MessageLocation }) {
  const { data: message, error, refetch } = useMessage(location);
  if (message) {
    return (
      <div className="space-y-4 border-t border-border p-4">
        {message.invitation && (
          <InvitationCard location={location} invitation={message.invitation} canSend={false} />
        )}
        <AttachmentList location={location} attachments={message.attachments} />
        <MessageBody message={message} />
      </div>
    );
  }
  if (error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  return <p className="px-4 pb-4 text-sm text-text-muted">Loading…</p>;
}
