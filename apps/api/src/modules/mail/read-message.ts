import { text } from "node:stream/consumers";
import type {
  MailAddress,
  MessageSummary,
  MessageThread,
  SenderWarning,
  Unsubscribe,
} from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { answerFrom } from "../invitations/answer-flags.js";
import type { StoredInvitation } from "../invitations/read-invitation.js";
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
import { isCalendar, messageParts, type AttachmentPart } from "./message-parts.js";

export interface StoredMessage {
  summary: MessageSummary;
  cc: MailAddress[];
  thread: MessageThread;
  warnings: SenderWarning[];
  unsubscribe: Unsubscribe | null;
  // Only when it goes by mail.
  unsubscribeMail?: UnsubscribeMail;
  invitation?: StoredInvitation;
  content: MessageContent[];
  attachments: AttachmentPart[];
  truncated: boolean;
}

// Far more than anyone reads, but it keeps a broken message from filling the memory.
const MAX_CONTENT_BYTES = 2_000_000;
const MAX_CALENDAR_BYTES = 200_000;

async function readText(client: ImapFlow, uid: number, part: string) {
  const { content } = await client.download(String(uid), part, {
    uid: true,
    maxBytes: MAX_CONTENT_BYTES,
  });
  if (!content) {
    return "";
  }
  return text(content);
}

async function readCalendar(client: ImapFlow, uid: number, files: AttachmentPart[]) {
  const file = files.find(isCalendar);
  if (!file || file.size > MAX_CALENDAR_BYTES) {
    return undefined;
  }
  return { part: file.part, source: await readText(client, uid, file.part) };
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
  for (const { part, type } of parts) {
    content.push({ type, text: await readText(client, uid, part) });
  }
  const calendar = await readCalendar(client, uid, attachments);
  const summary = toSummary(message);
  const headers = message.headers?.toString() ?? "";
  const warnings = senderWarnings(summary.from, headers);
  return {
    summary,
    warnings,
    ...unsubscribeFrom(headers, warnings),
    invitation: calendar && { ...calendar, answer: answerFrom(message.flags) },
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
