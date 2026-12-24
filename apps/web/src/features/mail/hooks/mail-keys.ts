import type { FolderLocation, MessageListQuery, MessageLocation } from "../mail.api.js";

export const mailKeys = {
  folders: (mailboxId: string) => ["folders", mailboxId],
  mailboxLists: (mailboxId: string) => ["messages", mailboxId],
  // Every list of this folder, whatever the filter or search.
  lists: ({ mailboxId, folder }: FolderLocation) => ["messages", mailboxId, folder],
  list: ({ mailboxId, folder, search, filter }: MessageListQuery) => [
    "messages",
    mailboxId,
    folder,
    { search, filter },
  ],
  message: ({ mailboxId, folder, uid }: MessageLocation) => ["message", mailboxId, folder, uid],
};

// The inbox updates by itself. This is for the other folders, and for when that doesn't work.
export const CHECK_MAIL_MS = 60_000;
