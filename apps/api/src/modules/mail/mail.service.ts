import type {
  ChangeFlagsInput,
  ListMessagesQuery,
  MailFolder,
  Message,
  MessagePage,
  MovedMessages,
  MoveTarget,
} from "@hamptermail/shared";
import type { SecretBox } from "../../lib/secret-box.js";
import type { MailboxesRepository, ReadableMailbox } from "../mailboxes/mailboxes.repository.js";
import type { MailAccount } from "./imap-pool.js";
import type { MailStore } from "./mail-store.js";
import { MailboxUnavailableError } from "./mailbox-unavailable-error.js";
import { messageBody } from "./message-body.js";
import { NoPermissionError } from "./no-permission-error.js";
import type { AttachmentFile, AttachmentLocation } from "./read-attachment.js";

export interface MailReader {
  mailboxId: string;
  userId: string;
}

// Undefined means it doesn't exist, or that this user has no access to the mailbox.
export interface MailService {
  listFolders: (reader: MailReader) => Promise<MailFolder[] | undefined>;
  listMessages: (reader: MailReader, query: ListMessagesQuery) => Promise<MessagePage | undefined>;
  readMessage: (reader: MailReader, folder: string, uid: number) => Promise<Message | undefined>;
  readAttachment: (
    reader: MailReader,
    location: AttachmentLocation,
  ) => Promise<AttachmentFile | undefined>;
  changeFlags: (
    reader: MailReader,
    folder: string,
    uids: number[],
    flags: ChangeFlagsInput,
  ) => Promise<boolean>;
  moveMessages: (
    reader: MailReader,
    folder: string,
    uids: number[],
    target: MoveTarget,
  ) => Promise<MovedMessages | undefined>;
  deleteForever: (reader: MailReader, folder: string, uids: number[]) => Promise<boolean>;
  close: () => void;
}

interface MailDeps {
  mailboxes: Pick<MailboxesRepository, "findReadable">;
  passwords: SecretBox;
  store: MailStore;
}

export function createMailService({ mailboxes, passwords, store }: MailDeps): MailService {
  function passwordOf({ encryptedPassword, address }: ReadableMailbox) {
    try {
      return passwords.decrypt(encryptedPassword, address);
    } catch {
      // Happens after AUTH_SECRET changed. Entering the password again fixes it.
      throw new MailboxUnavailableError("WRONG_PASSWORD");
    }
  }

  async function withAccount<T>(
    reader: MailReader,
    task: (account: MailAccount) => Promise<T>,
    needsDelete = false,
  ) {
    const mailbox = await mailboxes.findReadable(reader.mailboxId, reader.userId);
    if (!mailbox) {
      return undefined;
    }
    if (needsDelete && !mailbox.canDelete) {
      throw new NoPermissionError();
    }
    const { id, address, server } = mailbox;
    return task({ id, server, credentials: { address, password: passwordOf(mailbox) } });
  }

  return {
    listFolders: (reader) => withAccount(reader, (account) => store.listFolders(account)),
    listMessages: (reader, query) =>
      withAccount(reader, (account) => store.listMessages(account, query)),
    readMessage: async (reader, folder, uid) => {
      const stored = await withAccount(reader, (account) =>
        store.readMessage(account, folder, uid),
      );
      if (!stored) {
        return undefined;
      }
      const url = `/api/my-mailboxes/${reader.mailboxId}/messages/${String(uid)}/attachments`;
      const { html, text, attachments } = messageBody(
        stored.content,
        stored.attachments,
        (part) => `${url}/${part}?folder=${encodeURIComponent(folder)}`,
      );
      return {
        ...stored.summary,
        cc: stored.cc,
        truncated: stored.truncated,
        html,
        text,
        attachments: attachments.map(({ part, name, type, size }) => ({ part, name, type, size })),
      };
    },
    readAttachment: (reader, location) =>
      withAccount(reader, (account) => store.readAttachment(account, location)),
    changeFlags: async (reader, folder, uids, flags) => {
      const changed = await withAccount(reader, (account) =>
        store.changeFlags(account, folder, uids, flags),
      );
      return changed ?? false;
    },
    // Moving takes a message away from its folder, so it needs the same right as deleting.
    moveMessages: (reader, folder, uids, target) =>
      withAccount(reader, (account) => store.moveMessages(account, folder, uids, target), true),
    deleteForever: async (reader, folder, uids) => {
      const deleted = await withAccount(
        reader,
        (account) => store.deleteForever(account, folder, uids),
        true,
      );
      return deleted ?? false;
    },
    close: () => {
      store.close();
    },
  };
}
