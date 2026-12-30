import type { Attachment } from "@hamptermail/shared";
import type { MessageStructureObject } from "imapflow";

export interface ContentPart {
  part: string;
  type: "text/html" | "text/plain";
  size: number;
}

export interface AttachmentPart extends Attachment {
  // Set when the HTML can show it, as in <img src="cid:...">.
  contentId?: string;
}

interface MessageParts {
  content: ContentPart[];
  attachments: AttachmentPart[];
}

// base64 turns every 57 bytes into a line of 78.
const BASE64_RATIO = 57 / 78;

function decodedSize({ size = 0, encoding = "" }: MessageStructureObject) {
  if (encoding.toLowerCase() === "base64") {
    return Math.round(size * BASE64_RATIO);
  }
  return size;
}

function fileName(node: MessageStructureObject) {
  return node.dispositionParameters?.filename ?? node.parameters?.name;
}

function attachmentName(node: MessageStructureObject) {
  const name = fileName(node);
  if (name) {
    return name;
  }
  if (node.type === "message/rfc822") {
    return `${node.envelope?.subject ?? "message"}.eml`;
  }
  if (node.type === "text/calendar") {
    return "invite.ics";
  }
  return "attachment";
}

function leafParts(node: MessageStructureObject): MessageParts {
  // A message without multiple parts has no part number, but IMAP calls it 1.
  const part = node.part ?? "1";
  const { type } = node;
  const isFile = node.disposition === "attachment" || fileName(node) !== undefined;
  if ((type === "text/html" || type === "text/plain") && !isFile) {
    return { content: [{ part, type, size: node.size ?? 0 }], attachments: [] };
  }
  const attachment: AttachmentPart = {
    part,
    name: attachmentName(node),
    type,
    size: decodedSize(node),
    contentId: node.id?.replace(/^<|>$/g, ""),
  };
  return { content: [], attachments: [attachment] };
}

export function isCalendar({ type, name }: Pick<Attachment, "type" | "name">) {
  return type === "text/calendar" || type === "application/ics" || /\.ics$/i.test(name);
}

// The same text in several formats, simplest first.
function pickAlternative(versions: MessageParts[]) {
  const withHtml = versions.findLast(({ content }) =>
    content.some(({ type }) => type === "text/html"),
  );
  const picked = withHtml ?? versions.findLast(({ content }) => content.length > 0);
  return picked?.content ?? [];
}

// Sorts a message into what to show and what to list as attachments.
export function messageParts(node: MessageStructureObject): MessageParts {
  // A forwarded message has parts of its own, but to the reader it is one file.
  if (!node.childNodes || node.type === "message/rfc822") {
    return leafParts(node);
  }
  const children = node.childNodes.map(messageParts);
  const attachments = children.flatMap((child) => child.attachments);
  if (node.type === "multipart/alternative") {
    return { content: pickAlternative(children), attachments };
  }
  return { content: children.flatMap((child) => child.content), attachments };
}
