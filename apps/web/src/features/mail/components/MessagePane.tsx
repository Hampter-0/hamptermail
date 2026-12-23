import { useMessage } from "../hooks/useMessage.js";
import type { MessageLocation } from "../mail.api.js";
import { MailProblem } from "./MailProblem.js";
import { MessageView } from "./MessageView.js";

interface MessagePaneProps {
  location: MessageLocation;
  onClose: () => void;
}

export function MessagePane({ location, onClose }: MessagePaneProps) {
  const { data: message, error, refetch } = useMessage(location);
  if (message) {
    return <MessageView location={location} message={message} onClose={onClose} />;
  }
  if (error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  return <p className="px-8 py-6 text-sm text-text-muted">Loading…</p>;
}
