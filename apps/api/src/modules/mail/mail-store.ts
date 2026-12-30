import type {
  ChangeFlagsInput,
  ConversationMessage,
  InvitationAnswer,
  ListMessagesQuery,
  MailFolder,
  MessagePage,
  MovedMessages,
  MoveTarget,
  OriginalMessage,
  SavedFolder,
  SaveFolderInput,
  SearchMessagesQuery,
  SearchPage,
} from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { emptyFolder, removeFolder } from "../folders/remove-folder.js";
import { changeFolder, createFolder } from "../folders/save-folder.js";
import { answerFlags } from "../invitations/answer-flags.js";
import { removeDraft, saveMessage } from "./drafts.js";
import { listFolders } from "./folders.js";
import { createImapPool, type ImapPool, type MailAccount } from "./imap-pool.js";
import { inFolder } from "./in-folder.js";
import { listMessages } from "./message-list.js";
import { deleteForever, moveMessages } from "./move-messages.js";
import { readAttachment, type AttachmentFile, type AttachmentLocation } from "./read-attachment.js";
import { readConversation } from "./read-conversation.js";
import { readDraft, type StoredDraft } from "./read-draft.js";
import { readMessage, type StoredMessage } from "./read-message.js";
import { searchEverywhere } from "./search-everywhere.js";

// The mail itself, which stays on the mail server. Undefined means the folder or message is gone.
export interface MailStore {
  listFolders: (account: MailAccount) => Promise<MailFolder[]>;
  createFolder: (account: MailAccount, input: SaveFolderInput) => Promise<SavedFolder | undefined>;
  changeFolder: (
    account: MailAccount,
    path: string,
    input: SaveFolderInput,
  ) => Promise<SavedFolder | undefined>;
  removeFolder: (account: MailAccount, path: string) => Promise<boolean | undefined>;
  emptyFolder: (account: MailAccount, path: string) => Promise<boolean | undefined>;
  listMessages: (
    account: MailAccount,
    query: ListMessagesQuery,
  ) => Promise<MessagePage | undefined>;
  searchEverywhere: (account: MailAccount, query: SearchMessagesQuery) => Promise<SearchPage>;
  readMessage: (
    account: MailAccount,
    folder: string,
    uid: number,
  ) => Promise<StoredMessage | undefined>;
  readConversation: (
    account: MailAccount,
    folder: string,
    uid: number,
  ) => Promise<ConversationMessage[] | undefined>;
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
  // Returns its number in the folder, or null when the mail server doesn't tell.
  saveMessage: (
    account: MailAccount,
    role: "sent" | "drafts" | "inbox",
    content: Buffer,
    flags: string[],
  ) => Promise<number | null>;
  readDraft: (account: MailAccount, uid: number) => Promise<StoredDraft | undefined>;
  removeDraft: (account: MailAccount, uid: number) => Promise<void>;
  markReplied: (account: MailAccount, original: OriginalMessage) => Promise<void>;
  markAnswered: (
    account: MailAccount,
    folder: string,
    uid: number,
    answer: InvitationAnswer,
  ) => Promise<void>;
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

// Reading every folder can take a while, so it doesn't use the connection that opens your mail.
async function searchOnOwnConnection(
  pool: ImapPool,
  account: MailAccount,
  query: SearchMessagesQuery,
) {
  const folders = await pool.use(account, listFolders);
  const paths = folders.filter(({ selectable }) => selectable).map(({ path }) => path);
  const client = await pool.open(account);
  try {
    return await searchEverywhere(client, paths, query);
  } finally {
    client.close();
  }
}

const REPLIED_FLAGS = { reply: "\\Answered", forward: "$Forwarded" };

export function createImapMailStore(): MailStore {
  const pool = createImapPool();

  return {
    listFolders: (account) => pool.use(account, listFolders),
    createFolder: (account, input) => pool.use(account, (client) => createFolder(client, input)),
    changeFolder: (account, path, input) =>
      pool.use(account, (client) => changeFolder(client, path, input)),
    removeFolder: (account, path) => pool.use(account, (client) => removeFolder(client, path)),
    emptyFolder: (account, path) => pool.use(account, (client) => emptyFolder(client, path)),
    listMessages: (account, query) =>
      pool.use(account, (client) =>
        inFolder(client, query.folder, () => listMessages(client, query)),
      ),
    searchEverywhere: (account, query) => searchOnOwnConnection(pool, account, query),
    readMessage: (account, folder, uid) =>
      pool.use(account, (client) => inFolder(client, folder, () => readMessage(client, uid))),
    readConversation: (account, folder, uid) =>
      pool.use(account, (client) => readConversation(client, folder, uid)),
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
    saveMessage: (account, role, content, flags) =>
      pool.use(account, (client) => saveMessage(client, role, content, flags)),
    readDraft: (account, uid) => pool.use(account, (client) => readDraft(client, uid)),
    removeDraft: (account, uid) => pool.use(account, (client) => removeDraft(client, uid)),
    markReplied: async (account, { folder, uid, kind }) => {
      await pool.use(account, (client) =>
        inFolder(client, folder, () => setFlag(client, [uid], REPLIED_FLAGS[kind], true)),
      );
    },
    markAnswered: async (account, folder, uid, answer) => {
      const { add, remove } = answerFlags(answer);
      await pool.use(account, (client) =>
        inFolder(client, folder, async () => {
          await client.messageFlagsRemove(String(uid), remove, { uid: true });
          await setFlag(client, [uid], add, true);
        }),
      );
    },
    close: () => {
      pool.close();
    },
  };
}
