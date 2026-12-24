import type { FolderRole, MovedMessages, MoveTarget } from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { listFolders } from "./folders.js";
import { inFolder } from "./in-folder.js";

const DEFAULT_NAMES: Record<FolderRole, string> = {
  inbox: "INBOX",
  sent: "Sent",
  drafts: "Drafts",
  archive: "Archive",
  junk: "Junk",
  trash: "Trash",
};

// docker-mailserver has no archive folder until someone makes one.
async function folderWithRole(client: ImapFlow, role: FolderRole) {
  const existing = (await listFolders(client)).find((folder) => folder.role === role);
  if (existing) {
    return existing.path;
  }
  const { path } = await client.mailboxCreate(DEFAULT_NAMES[role]);
  await client.mailboxSubscribe(path);
  return path;
}

async function targetPath(client: ImapFlow, target: MoveTarget) {
  if ("role" in target) {
    return folderWithRole(client, target.role);
  }
  const folders = await listFolders(client);
  return folders.find(({ path, selectable }) => selectable && path === target.folder)?.path;
}

export async function moveMessages(
  client: ImapFlow,
  folder: string,
  uids: number[],
  target: MoveTarget,
): Promise<MovedMessages | undefined> {
  const destination = await targetPath(client, target);
  if (!destination) {
    return undefined;
  }
  if (destination === folder) {
    return { folder, uids };
  }
  return inFolder(client, folder, async () => {
    const moved = await client.messageMove(uids.join(","), destination, { uid: true });
    if (!moved) {
      throw new Error("The mail server refused to move the messages");
    }
    // They get new numbers in the other folder.
    return { folder: destination, uids: [...(moved.uidMap?.values() ?? [])] };
  });
}

// Undefined when this isn't the trash: anything else has to go there first.
export async function deleteForever(client: ImapFlow, folder: string, uids: number[]) {
  const folders = await listFolders(client);
  if (!folders.some(({ path, role }) => path === folder && role === "trash")) {
    return undefined;
  }
  return inFolder(client, folder, async () => {
    if (!(await client.messageDelete(uids.join(","), { uid: true }))) {
      throw new Error("The mail server refused to delete the messages");
    }
    return true;
  });
}
