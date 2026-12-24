import type { SavedFolder, SaveFolderInput } from "@hamptermail/shared";
import type { ImapFlow, ListResponse } from "imapflow";
import { inFolder } from "../mail/in-folder.js";
import { FolderError } from "./folder-error.js";

// Undefined when the folder it should go in is gone.
function pathFor({ name, parent }: SaveFolderInput, folders: ListResponse[]) {
  const delimiter = folders[0]?.delimiter ?? "/";
  if (name.includes(delimiter)) {
    throw new FolderError("NAME_NOT_ALLOWED");
  }
  if (parent === null) {
    return name;
  }
  if (!folders.some(({ path }) => path === parent)) {
    return undefined;
  }
  return `${parent}${delimiter}${name}`;
}

// Only the mail server knows which names it takes.
async function tryName<T>(task: () => Promise<T>) {
  try {
    return await task();
  } catch (error) {
    if (error instanceof Error && "responseStatus" in error && error.responseStatus === "NO") {
      throw new FolderError("NAME_NOT_ALLOWED");
    }
    throw error;
  }
}

export async function createFolder(client: ImapFlow, input: SaveFolderInput) {
  const wanted = pathFor(input, await client.list());
  if (!wanted) {
    return undefined;
  }
  const { path, created } = await tryName(() => client.mailboxCreate(wanted));
  if (!created) {
    throw new FolderError("ALREADY_EXISTS");
  }
  return { path };
}

// Other mail apps only show folders you're subscribed to, and that goes by name.
async function moveSubscriptions(client: ImapFlow, folders: ListResponse[], to: string) {
  const [from] = folders;
  for (const { path, subscribed } of folders) {
    if (from && subscribed) {
      await client.mailboxUnsubscribe(path);
      await client.mailboxSubscribe(to + path.slice(from.path.length));
    }
  }
}

export async function changeFolder(
  client: ImapFlow,
  path: string,
  input: SaveFolderInput,
): Promise<SavedFolder | undefined> {
  const folders = await client.list();
  const folder = folders.find((item) => item.path === path);
  const wanted = pathFor(input, folders);
  if (!folder || !wanted) {
    return undefined;
  }
  if (folder.specialUse) {
    throw new FolderError("SPECIAL_FOLDER");
  }
  if (wanted === path) {
    return { path };
  }
  if (folders.some((item) => item.path === wanted)) {
    throw new FolderError("ALREADY_EXISTS");
  }
  const inside = folders.filter((item) => item.path.startsWith(path + folder.delimiter));
  if (input.parent === path || inside.some((item) => item.path === input.parent)) {
    throw new FolderError("NAME_NOT_ALLOWED");
  }

  // Waits for whatever else is busy on this connection.
  return inFolder(client, "INBOX", async () => {
    const { newPath } = await tryName(() => client.mailboxRename(path, wanted));
    await moveSubscriptions(client, [folder, ...inside], newPath);
    return { path: newPath };
  });
}
