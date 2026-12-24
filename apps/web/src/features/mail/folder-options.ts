import type { MailFolder } from "@hamptermail/shared";
import { folderLabel } from "./format.js";

const INDENT = "\u2003";

export function folderOptions(folders: MailFolder[]) {
  return folders.map((folder) => ({
    value: folder.path,
    label: `${INDENT.repeat(folder.depth)}${folderLabel(folder)}`,
  }));
}

function isInside(folder: MailFolder, path: string, folders: MailFolder[]): boolean {
  if (folder.path === path) {
    return true;
  }
  const parent = folders.find((item) => item.path === folder.parent);
  return parent !== undefined && isInside(parent, path, folders);
}

// Where a folder can go: not in itself, and only in the folders you made. Leave out the folder
// for a new one.
export function parentOptions(folders: MailFolder[], folder?: MailFolder) {
  const possible = folders.filter(({ role, path }) => !role || path === folder?.parent);
  if (!folder) {
    return folderOptions(possible);
  }
  return folderOptions(possible.filter((item) => !isInside(item, folder.path, folders)));
}
