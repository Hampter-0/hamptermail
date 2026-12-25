import type {
  ChangeFlagsInput,
  ConversationMessage,
  ListMessagesQuery,
  MailFolder,
  Message,
  MessagePage,
  MovedMessages,
  MoveTarget,
  SearchMessagesQuery,
  SearchPage,
} from "@hamptermail/shared";
import type { MailAccount } from "./imap-pool.js";
import type { MailAccounts, MailReader } from "./mail-accounts.js";
import type { MailStore } from "./mail-store.js";
import { messageBody } from "./message-body.js";
import type { AttachmentFile, AttachmentLocation } from "./read-attachment.js";

// Undefined means it doesn't exist, or that this user has no access to the mailbox.
export interface MailService {
  listFolders: (reader: MailReader) => Promise<MailFolder[] | undefined>;
  listMessages: (reader: MailReader, query: ListMessagesQuery) => Promise<MessagePage | undefined>;
  searchMessages: (
    reader: MailReader,
    query: SearchMessagesQuery,
  ) => Promise<SearchPage | undefined>;
  readMessage: (reader: MailReader, folder: string, uid: number) => Promise<Message | undefined>;
  // The other messages it belongs with.
  readConversation: (
    reader: MailReader,
    folder: string,
    uid: number,
  ) => Promise<ConversationMessage[] | undefined>;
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
  accounts: MailAccounts;
  store: MailStore;
}

export function createMailService({ accounts, store }: MailDeps): MailService {
  async function withAccount<T>(
    reader: MailReader,
    task: (account: MailAccount) => Promise<T>,
    ...neededRights: "canDelete"[]
  ) {
    const account = await accounts.find(reader, ...neededRights);
    return account && task(account);
  }

  return {
    listFolders: (reader) => withAccount(reader, (account) => store.listFolders(account)),
    listMessages: (reader, query) =>
      withAccount(reader, (account) => store.listMessages(account, query)),
    searchMessages: (reader, query) =>
      withAccount(reader, (account) => store.searchEverywhere(account, query)),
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
        ...stored.thread,
        warnings: stored.warnings,
        unsubscribe: stored.unsubscribe,
        truncated: stored.truncated,
        html,
        text,
        attachments: attachments.map(({ part, name, type, size }) => ({ part, name, type, size })),
      };
    },
    readConversation: (reader, folder, uid) =>
      withAccount(reader, (account) => store.readConversation(account, folder, uid)),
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
      withAccount(
        reader,
        (account) => store.moveMessages(account, folder, uids, target),
        "canDelete",
      ),
    deleteForever: async (reader, folder, uids) => {
      const deleted = await withAccount(
        reader,
        (account) => store.deleteForever(account, folder, uids),
        "canDelete",
      );
      return deleted ?? false;
    },
    close: () => {
      store.close();
    },
  };
}
