import type {
  ChangeFlagsInput,
  ListMessagesQuery,
  MailFolder,
  MessagePage,
  MovedMessages,
  MoveTarget,
} from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { listFolders } from "./folders.js";
import { createImapPool, type MailAccount } from "./imap-pool.js";
import { inFolder } from "./in-folder.js";
import { listMessages } from "./message-list.js";
import { deleteForever, moveMessages } from "./move-messages.js";
import { readAttachment, type AttachmentFile, type AttachmentLocation } from "./read-attachment.js";
import { readMessage, type StoredMessage } from "./read-message.js";

// The mail itself, which stays on the mail server. Undefined means the folder or message is gone.
export interface MailStore {
  listFolders: (account: MailAccount) => Promise<MailFolder[]>;
  listMessages: (
    account: MailAccount,
    query: ListMessagesQuery,
  ) => Promise<MessagePage | undefined>;
  readMessage: (
    account: MailAccount,
    folder: string,
    uid: number,
  ) => Promise<StoredMessage | undefined>;
  readAttachment: (
    account: MailAccount,
    location: AttachmentLocation,
  ) => Promise<AttachmentFile | undefined>;
  changeFlags: (
    account: MailAccount,
    folder: string,
    uids: number[],
    flags: ChangeFlagsInput,
  ) => Promise<boolean>;
  moveMessages: (
    account: MailAccount,
    folder: string,
    uids: number[],
    target: MoveTarget,
  ) => Promise<MovedMessages | undefined>;
  // Only works in the trash.
  deleteForever: (account: MailAccount, folder: string, uids: number[]) => Promise<boolean>;
  close: () => void;
}

async function setFlag(client: ImapFlow, uids: number[], flag: string, on: boolean | undefined) {
  if (on === undefined) {
    return;
  }
  if (on) {
    await client.messageFlagsAdd(uids.join(","), [flag], { uid: true });
    return;
  }
  await client.messageFlagsRemove(uids.join(","), [flag], { uid: true });
}

export function createImapMailStore(): MailStore {
  const pool = createImapPool();

  return {
    listFolders: (account) => pool.use(account, listFolders),
    listMessages: (account, query) =>
      pool.use(account, (client) =>
        inFolder(client, query.folder, () => listMessages(client, query)),
      ),
    readMessage: (account, folder, uid) =>
      pool.use(account, (client) => inFolder(client, folder, () => readMessage(client, uid))),
    readAttachment: (account, location) => readAttachment(pool, account, location),
    changeFlags: async (account, folder, uids, { seen, flagged }) => {
      const changed = await pool.use(account, (client) =>
        inFolder(client, folder, async () => {
          await setFlag(client, uids, "\\Seen", seen);
          await setFlag(client, uids, "\\Flagged", flagged);
          return true;
        }),
      );
      return changed ?? false;
    },
    moveMessages: (account, folder, uids, target) =>
      pool.use(account, (client) => moveMessages(client, folder, uids, target)),
    deleteForever: async (account, folder, uids) => {
      const deleted = await pool.use(account, (client) => deleteForever(client, folder, uids));
      return deleted ?? false;
    },
    close: () => {
      pool.close();
    },
  };
}
