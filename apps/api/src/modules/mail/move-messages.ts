import type { MovedMessages, MoveTarget } from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { folderWithRole } from "./folder-with-role.js";
import { listFolders } from "./folders.js";
import { inFolder } from "./in-folder.js";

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
