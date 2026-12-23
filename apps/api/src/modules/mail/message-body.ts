import { escapeHtml } from "../email/templates/escape.js";
import type { ContentPart, AttachmentPart } from "./message-parts.js";

export type MessageContent = Pick<ContentPart, "type"> & { text: string };

function toHtml({ type, text }: MessageContent) {
  if (type === "text/html") {
    return text;
  }
  return `<pre style="white-space:pre-wrap">${escapeHtml(text)}</pre>`;
}

function decodeContentId(id: string) {
  try {
    return decodeURIComponent(id);
  } catch {
    return id;
  }
}

export function messageBody(
  content: MessageContent[],
  attachments: AttachmentPart[],
  attachmentUrl: (part: string) => string,
) {
  if (!content.some(({ type }) => type === "text/html")) {
    return { html: null, text: content.map(({ text }) => text).join("\n\n"), attachments };
  }

  const shownParts = new Set<string>();
  const html = content
    .map(toHtml)
    .join("\n")
    .replace(/cid:([^"'\s)>]+)/gi, (link, id: string) => {
      const image = attachments.find(({ contentId }) => contentId === decodeContentId(id));
      if (!image) {
        return link;
      }
      shownParts.add(image.part);
      return attachmentUrl(image.part);
    });
  // Images inside the text don't need to be listed again below it.
  return { html, text: null, attachments: attachments.filter(({ part }) => !shownParts.has(part)) };
}
