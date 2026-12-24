import type { MailFolder, SaveFolderInput } from "@hamptermail/shared";
import { failure, type FakeApiState } from "./fake-api.js";

function ownFolder(path: string): MailFolder {
  const names = path.split("/");
  return {
    path,
    name: names.at(-1) ?? "",
    parent: names.slice(0, -1).join("/") || null,
    role: null,
    depth: names.length - 1,
    selectable: true,
    unread: 0,
  };
}

export function foldersOf(state: FakeApiState): MailFolder[] {
  const unread = state.messages.filter(({ seen }) => !seen).length;
  const base = { parent: null, depth: 0, selectable: true };
  return [
    { ...base, path: "INBOX", name: "INBOX", role: "inbox", unread },
    { ...base, path: "Sent", name: "Sent", role: "sent", unread: 0 },
    { ...base, path: "Drafts", name: "Drafts", role: "drafts", unread: 0 },
    ...state.folders.map(ownFolder),
    { ...base, path: "Trash", name: "Trash", role: "trash", unread: 0 },
  ];
}

function pathOf({ name, parent }: SaveFolderInput) {
  if (parent === null) {
    return name;
  }
  return `${parent}/${name}`;
}

export function respondToFolders(
  state: FakeApiState,
  action: string,
  folder: string,
  body: unknown,
) {
  if (action === "POST /folders/empty") {
    state.messages = [];
    return new Response(null, { status: 204 });
  }
  if (action === "DELETE /folders") {
    state.folders = state.folders.filter((path) => path !== folder);
    return new Response(null, { status: 204 });
  }
  if (action !== "POST /folders" && action !== "PUT /folders") {
    return undefined;
  }
  const path = pathOf(body as SaveFolderInput);
  if (state.folders.includes(path)) {
    return failure(409, "ALREADY_EXISTS");
  }
  state.folders = [...state.folders.filter((current) => current !== folder), path].sort();
  return Response.json({ path });
}
