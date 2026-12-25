import type { SentMessage } from "@hamptermail/shared";

export function sentText({ rejected, savedToSent }: SentMessage) {
  if (rejected.length > 0) {
    return `Sent, but the mail server refused ${rejected.join(", ")}.`;
  }
  if (!savedToSent) {
    return "Sent, but there is no copy in Sent.";
  }
  return "Message sent.";
}
