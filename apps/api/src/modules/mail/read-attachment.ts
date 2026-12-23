import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";
import type { ImapFlow } from "imapflow";
import type { ImapPool, MailAccount } from "./imap-pool.js";
import { inFolder } from "./in-folder.js";
import { messageParts, type AttachmentPart } from "./message-parts.js";

export interface AttachmentFile {
  name: string;
  type: string;
  content: Readable;
}

export interface AttachmentLocation {
  folder: string;
  uid: number;
  part: string;
}

const SMALL_BYTES = 5_000_000;

async function findAttachment(client: ImapFlow, { uid, part }: AttachmentLocation) {
  const message = await client.fetchOne(String(uid), { bodyStructure: true }, { uid: true });
  if (!message || !message.bodyStructure) {
    return undefined;
  }
  return messageParts(message.bodyStructure).attachments.find((file) => file.part === part);
}

async function download(client: ImapFlow, { uid, part }: AttachmentLocation) {
  const { content } = await client.download(String(uid), part, { uid: true, decodeText: false });
  return content;
}

async function streamLarge(
  pool: ImapPool,
  account: MailAccount,
  location: AttachmentLocation,
): Promise<Readable | undefined> {
  const client = await pool.open(account);
  try {
    await client.mailboxOpen(location.folder, { readOnly: true });
    const content = await download(client, location);
    if (!content) {
      client.close();
      return undefined;
    }
    content.once("close", () => {
      client.close();
    });
    return content;
  } catch (error) {
    client.close();
    throw error;
  }
}

export async function readAttachment(
  pool: ImapPool,
  account: MailAccount,
  location: AttachmentLocation,
): Promise<AttachmentFile | undefined> {
  const found = await pool.use(account, (client) =>
    inFolder(client, location.folder, async () => {
      const file = await findAttachment(client, location);
      if (!file || file.size > SMALL_BYTES) {
        return { file };
      }
      const content = await download(client, location);
      return { file, bytes: content && (await buffer(content)) };
    }),
  );
  if (!found?.file) {
    return undefined;
  }

  const { name, type }: AttachmentPart = found.file;
  if (found.bytes) {
    return { name, type, content: Readable.from([found.bytes]) };
  }
  // On the shared connection nobody could read mail until this download is done.
  const content = await streamLarge(pool, account, location);
  return content && { name, type, content };
}
