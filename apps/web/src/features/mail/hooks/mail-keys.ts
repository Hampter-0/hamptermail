import type { MessageFilter } from "@hamptermail/shared";
import type {
  FolderLocation,
  MessageListQuery,
  MessageLocation,
  MessageSearchQuery,
} from "../mail.api.js";

export const mailKeys = {
  folders: (mailboxId: string) => ["folders", mailboxId],
  mailboxLists: (mailboxId: string) => ["messages", mailboxId],
  // Every list of this folder, whatever the filter or search.
  lists: ({ mailboxId, folder }: FolderLocation) => ["messages", mailboxId, folder],
  list: ({ mailboxId, folder, search, filter, group }: MessageListQuery) => [
    "messages",
    mailboxId,
    folder,
    { search, filter, group },
  ],
  // Searches in all folders. Under the lists of the mailbox, so they refresh together.
  searches: (mailboxId: string) => ["messages", mailboxId, null],
  search: ({ mailboxId, search, filter }: MessageSearchQuery) => [
    "messages",
    mailboxId,
    null,
    { search, filter },
  ],
  // All inboxes together, whatever the filter.
  inboxes: ["inbox"],
  inbox: (filter: MessageFilter) => ["inbox", filter],
  scheduled: (mailboxId: string) => ["scheduled", mailboxId],
  conversations: (mailboxId: string) => ["conversation", mailboxId],
  conversation: ({ mailboxId, folder, uid }: MessageLocation) => [
    "conversation",
    mailboxId,
    folder,
    uid,
  ],
  message: ({ mailboxId, folder, uid }: MessageLocation) => ["message", mailboxId, folder, uid],
};

// The inbox updates by itself. This is for the other folders, and for when that doesn't work.
export const CHECK_MAIL_MS = 60_000;
