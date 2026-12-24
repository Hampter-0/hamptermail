import type { FolderRole, MailFolder } from "@hamptermail/shared";
import type { ImapFlow, ListResponse } from "imapflow";

const ROLES: Record<string, FolderRole | undefined> = {
  "\\Inbox": "inbox",
  "\\Sent": "sent",
  "\\Drafts": "drafts",
  "\\Archive": "archive",
  "\\Junk": "junk",
  "\\Trash": "trash",
};

function toFolder(folder: ListResponse): MailFolder {
  return {
    path: folder.path,
    name: folder.name,
    parent: folder.parentPath || null,
    role: ROLES[folder.specialUse ?? ""] ?? null,
    depth: folder.parent.length,
    selectable: !folder.flags.has("\\Noselect") && !folder.flags.has("\\NonExistent"),
    unread: folder.status?.unseen ?? 0,
  };
}

export async function listFolders(client: ImapFlow) {
  const folders = await client.list({ statusQuery: { unseen: true } });
  return folders.map(toFolder);
}
