import type { Message } from "@hamptermail/shared";
import { trustedSender } from "../trusted-sender.js";
import { HtmlBody } from "./HtmlBody.js";
import { TextBody } from "./TextBody.js";

interface MessageBodyProps {
  message: Message;
  onShowImages?: () => void;
}

export function MessageBody({ message, onShowImages }: MessageBodyProps) {
  if (message.html !== null) {
    return (
      <HtmlBody html={message.html} sender={trustedSender(message)} onShowImages={onShowImages} />
    );
  }
  return <TextBody text={message.text ?? ""} />;
}
