import { text } from "node:stream/consumers";
import type {
  MailAddress,
  MessageSummary,
  MessageThread,
  SenderWarning,
} from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import type { MessageContent } from "./message-body.js";
import { summaryFields, toAddresses, toSummary } from "./message-list.js";
import { checkHeaders, senderWarnings } from "./sender-warnings.js";
import { threadFields, threadOf } from "./thread-headers.js";
import { messageParts, type AttachmentPart, type ContentPart } from "./message-parts.js";

export interface StoredMessage {
  summary: MessageSummary;
  cc: MailAddress[];
  thread: MessageThread;
  warnings: SenderWarning[];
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

// Works on the folder that is open. Doesn't mark the message as read.
export async function readMessage(
  client: ImapFlow,
  uid: number,
): Promise<StoredMessage | undefined> {
  const message = await client.fetchOne(
    String(uid),
    { ...summaryFields, headers: [...threadFields.headers, ...checkHeaders] },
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
  return {
    summary,
    warnings: senderWarnings(summary.from, message.headers?.toString() ?? ""),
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
