import type { Message, Upload } from "@hamptermail/shared";
import type { ComposeKind } from "../mail/mail-search.js";
import { readMessage, type MessageLocation } from "../mail/mail.api.js";
import { startFrom, type ComposeStart } from "./compose-start.js";
import { copyAttachments, uploadUrl } from "./compose.api.js";

const IMAGE_LINK =
  /\/api\/my-mailboxes\/[\w-]+\/messages\/\d+\/attachments\/([\d.]+)\?[^"'\s)<>]*/g;

function shownParts(html: string | null) {
  const parts = [...(html ?? "").matchAll(IMAGE_LINK)].map(([, part = ""]) => part);
  return [...new Set(parts)];
}

function withUploads(message: Message, mailboxId: string, copies: Map<string, Upload>): Message {
  const html =
    message.html?.replace(IMAGE_LINK, (link, part: string) => {
      const copy = copies.get(part);
      if (!copy) {
        return link;
      }
      return uploadUrl(mailboxId, copy.id);
    }) ?? null;
  return { ...message, html };
}

function filesToCopy(kind: ComposeKind, { attachments }: Message) {
  // The people you answer already have the files.
  if (kind === "reply" || kind === "replyAll") {
    return [];
  }
  return attachments.map(({ part }) => part);
}

// Copies the files first: a draft gets a new number each time it's saved, so links to its own
// attachments would stop working.
export async function loadStart(
  kind: Exclude<ComposeKind, "new">,
  location: MessageLocation,
  ownAddress: string,
): Promise<ComposeStart> {
  const message = await readMessage(location);
  const parts = shownParts(message.html);
  const images = await copyAttachments(location, parts);
  const uploads = await copyAttachments(location, filesToCopy(kind, message));
  const copies = new Map(images.map((image, index) => [parts[index] ?? "", image]));
  const start = startFrom(kind, {
    message: withUploads(message, location.mailboxId, copies),
    folder: location.folder,
    ownAddress,
  });
  return { ...start, uploads, imageIds: images.map(({ id }) => id) };
}
