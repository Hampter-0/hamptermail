import type { Message } from "@hamptermail/shared";
import { HtmlBody } from "./HtmlBody.js";
import { TextBody } from "./TextBody.js";

export function MessageBody({ message }: { message: Message }) {
  if (message.html !== null) {
    return <HtmlBody html={message.html} sender={message.from[0]?.address} />;
  }
  return <TextBody text={message.text ?? ""} />;
}
