import { randomUUID } from "node:crypto";
import type { OutgoingMessage } from "@hamptermail/shared";
import { convert } from "html-to-text";
import MailComposer from "nodemailer/lib/mail-composer";
import { ORIGINAL_HEADER, originalToHeader } from "../mail/thread-headers.js";
import type { UploadFile } from "./upload-store.js";

export interface Sender {
  name: string;
  address: string;
}

export type MessageDetails = ReturnType<typeof newDetails>;

// The same for the copy in Sent, so mail apps see it's the same message.
export function newDetails(from: Sender) {
  const domain = from.address.split("@").at(-1) ?? "localhost";
  return { from, messageId: `<${randomUUID()}@${domain}>`, date: new Date() };
}

function toText(html: string) {
  return convert(html, {
    wordwrap: false,
    selectors: [
      { selector: "img", format: "skip" },
      { selector: "a", options: { hideLinkHrefIfSameAsText: true, ignoreHref: false } },
    ],
  });
}

const UPLOAD_LINK = /\/api\/my-mailboxes\/[\w-]+\/uploads\/([\w-]+)/g;

// Images inside the text point at our own server while you write. The receiver needs them in
// the message itself.
function withInlineImages(html: string, files: UploadFile[]) {
  const shown = new Set<string>();
  const linked = html.replace(UPLOAD_LINK, (link, id: string) => {
    if (!files.some((file) => file.id === id)) {
      return link;
    }
    shown.add(id);
    return `cid:${id}@hamptermail`;
  });
  return { html: linked, shown };
}

export function buildMessage(
  message: OutgoingMessage,
  files: UploadFile[],
  { from, messageId, date }: MessageDetails,
  kind: "delivery" | "copy" | "draft",
  // An answer to an invitation, for the calendar of the receiver.
  calendarReply?: string,
): Promise<Buffer> {
  const { html, shown } = withInlineImages(message.html, files);
  const headers: Record<string, string> = {};
  if (kind === "draft" && message.original) {
    headers[ORIGINAL_HEADER] = originalToHeader(message.original);
  }
  const node = new MailComposer({
    from,
    to: message.to,
    cc: message.cc,
    bcc: message.bcc,
    subject: message.subject,
    messageId,
    date,
    inReplyTo: message.inReplyTo ?? undefined,
    references: message.references,
    headers,
    icalEvent: calendarReply && { method: "REPLY", content: calendarReply },
    html,
    text: toText(html),
    attachments: files.map(({ id, name, type, content }) => {
      const file = { filename: name, contentType: type, content };
      if (shown.has(id)) {
        return { ...file, cid: `${id}@hamptermail` };
      }
      return file;
    }),
    // Everything we attach is already in memory.
    disableFileAccess: true,
    disableUrlAccess: true,
  }).compile();
  // The people in bcc must stay hidden from the others, but you want to see them yourself.
  node.keepBcc = kind !== "delivery";
  return node.build();
}
