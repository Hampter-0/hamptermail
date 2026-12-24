import type { ImapFlow } from "imapflow";
import { folderWithRole } from "../mail/folder-with-role.js";
import { listFolders } from "../mail/folders.js";
import { inFolder } from "../mail/in-folder.js";
import { FolderError } from "./folder-error.js";

async function moveToTrash(client: ImapFlow, folder: string) {
  const trash = await folderWithRole(client, "trash");
  await inFolder(client, folder, async () => {
    if (!client.mailbox || client.mailbox.exists === 0) {
      return;
    }
    if (!(await client.messageMove("1:*", trash))) {
      throw new Error("The mail server refused to move the messages");
    }
  });
}

// Its mail goes to the trash first, so a mistake can still be undone.
export async function removeFolder(client: ImapFlow, path: string) {
  const folders = await client.list();
  const folder = folders.find((item) => item.path === path);
  if (!folder) {
    return undefined;
  }
  if (folder.specialUse) {
    throw new FolderError("SPECIAL_FOLDER");
  }
  if (folders.some((item) => item.path.startsWith(path + folder.delimiter))) {
    throw new FolderError("HAS_SUBFOLDERS");
  }

  await moveToTrash(client, path);
  return inFolder(client, "INBOX", async () => {
    const status = await client.status(path, { messages: true });
    if (status && status.messages) {
      throw new Error("New mail came in while removing the folder");
    }
    await client.mailboxDelete(path);
    await client.mailboxUnsubscribe(path);
    return true;
  });
}

// Deletes everything in the trash or junk folder for good.
export async function emptyFolder(client: ImapFlow, path: string) {
  const folder = (await listFolders(client)).find((item) => item.path === path);
  if (!folder) {
    return undefined;
  }
  if (folder.role !== "trash" && folder.role !== "junk") {
    throw new FolderError("SPECIAL_FOLDER");
  }
  return inFolder(client, path, async () => {
    if (!client.mailbox || client.mailbox.exists === 0) {
      return true;
    }
    if (!(await client.messageDelete("1:*"))) {
      throw new Error("The mail server refused to delete the messages");
    }
    return true;
  });
}
