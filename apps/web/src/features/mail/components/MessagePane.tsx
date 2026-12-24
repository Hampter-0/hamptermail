import { useMessage } from "../hooks/useMessage.js";
import { MailProblem } from "./MailProblem.js";
import { MessageView, type MessageViewProps } from "./MessageView.js";

export function MessagePane(props: Omit<MessageViewProps, "message">) {
  const { data: message, error, refetch } = useMessage(props.location);
  if (message) {
    return <MessageView {...props} message={message} />;
  }
  if (error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  return <p className="px-8 py-6 text-sm text-text-muted">Loading…</p>;
}
