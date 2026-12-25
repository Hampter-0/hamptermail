import type { Readable } from "node:stream";
import type {
  HoldMessageInput,
  MailAddress,
  OutgoingMessage,
  SavedDraft,
  SentMessage,
  Upload,
} from "@hamptermail/shared";
import type { Logger } from "../../config/logger.js";
import type { MailAccount } from "../mail/imap-pool.js";
import type { MailAccounts, MailReader } from "../mail/mail-accounts.js";
import type { MailStore } from "../mail/mail-store.js";
import { buildMessage, newDetails } from "./build-message.js";
import { createHeldMessages } from "./held-messages.js";
import { SendError } from "./send-error.js";
import type { SendRaw } from "./smtp-sender.js";
import type { UploadFile, UploadStore } from "./upload-store.js";

// Undefined means the mailbox or message isn't there for this user.
export interface ComposeService {
  send: (reader: MailReader, message: OutgoingMessage) => Promise<SentMessage | undefined>;
  // Sends it a little later, so you can still take it back.
  hold: (reader: MailReader, message: HoldMessageInput) => Promise<boolean>;
  // False when it left already.
  takeBack: (reader: MailReader, id: string) => boolean;
  heldResult: (reader: MailReader, id: string) => Promise<SentMessage> | undefined;
  // Lets everything go that is still being held.
  releaseHeld: () => Promise<void>;
  saveDraft: (reader: MailReader, message: OutgoingMessage) => Promise<SavedDraft | undefined>;
  removeDraft: (reader: MailReader, uid: number) => Promise<boolean>;
  addUpload: (
    reader: MailReader,
    file: { name: string; type: string },
    content: Readable,
  ) => Promise<Upload | undefined>;
  // For forwarding, and for opening a draft again.
  copyAttachments: (
    reader: MailReader,
    folder: string,
    uid: number,
    parts: string[],
  ) => Promise<Upload[] | undefined>;
  readUpload: (reader: MailReader, id: string) => Promise<UploadFile | undefined>;
  close: () => Promise<void>;
}

interface ComposeDeps {
  accounts: MailAccounts;
  store: MailStore;
  sendRaw: SendRaw;
  uploads: UploadStore;
  // Keeps the people you write to, for completing their address next time.
  remember: (mailboxId: string, people: MailAddress[]) => Promise<void>;
  logger: Logger;
}

function senderOf({ displayName, credentials }: MailAccount) {
  return { name: displayName, address: credentials.address };
}

export function createComposeService({
  accounts,
  store,
  sendRaw,
  uploads,
  remember,
  logger,
}: ComposeDeps): ComposeService {
  const held = createHeldMessages();
  // Tied to the mailbox too, so losing access to it also closes off its files.
  const ownerOf = ({ mailboxId, userId }: MailReader) => `${userId} ${mailboxId}`;

  async function readFiles(reader: MailReader, ids: string[]) {
    const files: UploadFile[] = [];
    for (const id of ids) {
      const file = await uploads.read(ownerOf(reader), id);
      if (!file) {
        throw new SendError("UPLOAD_GONE");
      }
      files.push(file);
    }
    return files;
  }

  // The message is already out, so a problem here must not look like it wasn't sent.
  async function afterSending(task: string, run: () => Promise<unknown>) {
    try {
      await run();
      return true;
    } catch (error) {
      logger.warn({ err: error }, `Sent a message, but could not ${task}`);
      return false;
    }
  }

  // The files are read by now, so they can't disappear while a message is waiting.
  async function deliver(
    { mailboxId }: MailReader,
    account: MailAccount,
    message: OutgoingMessage,
    files: UploadFile[],
  ): Promise<SentMessage> {
    const details = newDetails(senderOf(account));
    const copy = await buildMessage(message, files, details, "copy");
    const recipients = [...message.to, ...message.cc, ...message.bcc];
    const rejected = await sendRaw(
      account,
      [...new Set(recipients.map(({ address }) => address))],
      await buildMessage(message, files, details, "delivery"),
    );

    const { draftUid, original } = message;
    const savedToSent = await afterSending("save a copy", () =>
      store.saveMessage(account, "sent", copy, ["\\Seen"]),
    );
    if (draftUid) {
      await afterSending("remove the draft", () => store.removeDraft(account, draftUid));
    }
    if (original) {
      await afterSending("mark the original", () => store.markReplied(account, original));
    }
    const reached = recipients.filter(({ address }) => !rejected.includes(address));
    await afterSending("remember the addresses", () => remember(mailboxId, reached));
    return { rejected, savedToSent };
  }

  return {
    send: async (reader, message) => {
      const account = await accounts.find(reader, "canSend");
      if (!account) {
        return undefined;
      }
      return deliver(reader, account, message, await readFiles(reader, message.uploadIds));
    },
    hold: async (reader, { id, seconds, ...message }) => {
      const account = await accounts.find(reader, "canSend");
      if (!account) {
        return false;
      }
      const files = await readFiles(reader, message.uploadIds);
      held.hold(ownerOf(reader), id, seconds, () => deliver(reader, account, message, files));
      return true;
    },
    takeBack: (reader, id) => held.takeBack(ownerOf(reader), id),
    heldResult: (reader, id) => held.resultOf(ownerOf(reader), id),
    releaseHeld: () => held.release(),
    saveDraft: async (reader, message) => {
      const account = await accounts.find(reader, "canSend");
      if (!account) {
        return undefined;
      }
      const files = await readFiles(reader, message.uploadIds);
      const raw = await buildMessage(message, files, newDetails(senderOf(account)), "draft");
      const draftUid = await store.saveMessage(account, "drafts", raw, ["\\Draft", "\\Seen"]);
      // First the new one, so there is always a version left.
      if (message.draftUid) {
        await store.removeDraft(account, message.draftUid);
      }
      return { draftUid };
    },
    removeDraft: async (reader, uid) => {
      const account = await accounts.find(reader, "canSend");
      if (!account) {
        return false;
      }
      await store.removeDraft(account, uid);
      return true;
    },
    addUpload: async (reader, file, content) => {
      if (!(await accounts.find(reader, "canSend"))) {
        return undefined;
      }
      return uploads.add(ownerOf(reader), file, content);
    },
    copyAttachments: async (reader, folder, uid, parts) => {
      const account = await accounts.find(reader, "canSend");
      if (!account) {
        return undefined;
      }
      const copies: Upload[] = [];
      for (const part of parts) {
        const file = await store.readAttachment(account, { folder, uid, part });
        if (!file) {
          return undefined;
        }
        copies.push(await uploads.add(ownerOf(reader), file, file.content));
      }
      return copies;
    },
    readUpload: async (reader, id) => {
      if (!(await accounts.find(reader, "canSend"))) {
        return undefined;
      }
      return uploads.read(ownerOf(reader), id);
    },
    close: () => uploads.close(),
  };
}
