import { text } from "node:stream/consumers";
import type {
  MailAddress,
  MessageSummary,
  MessageThread,
  SenderWarning,
  Unsubscribe,
} from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import type { MessageContent } from "./message-body.js";
import { summaryFields, toAddresses, toSummary } from "./message-list.js";
import { checkHeaders, senderWarnings } from "./sender-warnings.js";
import { threadFields, threadOf } from "./thread-headers.js";
import {
  mailToSend,
  unsubscribeHeaders,
  unsubscribeOption,
  type UnsubscribeMail,
} from "../unsubscribe/unsubscribe-options.js";
import { messageParts, type AttachmentPart, type ContentPart } from "./message-parts.js";

export interface StoredMessage {
  summary: MessageSummary;
  cc: MailAddress[];
  thread: MessageThread;
  warnings: SenderWarning[];
  unsubscribe: Unsubscribe | null;
  // Only when it goes by mail.
  unsubscribeMail?: UnsubscribeMail;
  content: MessageContent[];
  attachments: AttachmentPart[];
  truncated: boolean;
}

// Far more than anyone reads, but it keeps a broken message from filling the memory.
const MAX_CONTENT_BYTES = 2_000_000;

async function readContent(client: ImapFlow, uid: number, { part, type }: ContentPart) {
  const { content } = await client.download(String(uid), part, {
    uid: true,
    maxBytes: MAX_CONTENT_BYTES,
  });
  if (!content) {
    return { type, text: "" };
  }
  return { type, text: await text(content) };
}

// Answering a fake only tells them that someone reads this mailbox.
function unsubscribeFrom(headers: string, warnings: SenderWarning[]) {
  if (warnings.length > 0) {
    return { unsubscribe: null };
  }
  return { unsubscribe: unsubscribeOption(headers), unsubscribeMail: mailToSend(headers) };
}

// Works on the folder that is open. Doesn't mark the message as read.
export async function readMessage(
  client: ImapFlow,
  uid: number,
): Promise<StoredMessage | undefined> {
  const message = await client.fetchOne(
    String(uid),
    {
      ...summaryFields,
      headers: [...threadFields.headers, ...checkHeaders, ...unsubscribeHeaders],
    },
    { uid: true },
  );
  if (!message) {
    return undefined;
  }
  const { content: parts, attachments } = messageParts(
    message.bodyStructure ?? { type: "text/plain" },
  );
  const content: MessageContent[] = [];
  // One at a time: they share a connection.
  for (const part of parts) {
    content.push(await readContent(client, uid, part));
  }
  const summary = toSummary(message);
  const headers = message.headers?.toString() ?? "";
  const warnings = senderWarnings(summary.from, headers);
  return {
    summary,
    warnings,
    ...unsubscribeFrom(headers, warnings),
    cc: toAddresses(message.envelope?.cc),
    thread: {
      ...threadOf(message),
      replyTo: toAddresses(message.envelope?.replyTo),
      bcc: toAddresses(message.envelope?.bcc),
    },
    content,
    attachments,
    truncated: parts.some(({ size }) => size > MAX_CONTENT_BYTES),
  };
}
