import type { FolderRole } from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { listFolders } from "./folders.js";

const DEFAULT_NAMES: Record<FolderRole, string> = {
  inbox: "INBOX",
  sent: "Sent",
  drafts: "Drafts",
  archive: "Archive",
  junk: "Junk",
  trash: "Trash",
};

// docker-mailserver has no archive folder until someone makes one.
export async function folderWithRole(client: ImapFlow, role: FolderRole) {
  const existing = (await listFolders(client)).find((folder) => folder.role === role);
  if (existing) {
    return existing.path;
  }
  const { path } = await client.mailboxCreate(DEFAULT_NAMES[role]);
  await client.mailboxSubscribe(path);
  return path;
}
