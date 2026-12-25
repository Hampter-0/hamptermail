import type { Message } from "@hamptermail/shared";
import { HtmlBody } from "./HtmlBody.js";
import { TextBody } from "./TextBody.js";

export function MessageBody({ message }: { message: Message }) {
  if (message.html !== null) {
    let sender = message.from[0]?.address;
    // A fake shouldn't get the images you allowed for the real one.
    if (message.warnings.length > 0) {
      sender = undefined;
    }
    return <HtmlBody html={message.html} sender={sender} />;
  }
  return <TextBody text={message.text ?? ""} />;
}
