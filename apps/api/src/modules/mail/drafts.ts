import type { ImapFlow } from "imapflow";
import { folderWithRole } from "./folder-with-role.js";
import { inFolder } from "./in-folder.js";

// Returns its number, or null when the mail server doesn't tell.
export async function saveMessage(
  client: ImapFlow,
  role: "sent" | "drafts" | "inbox",
  content: Buffer,
  flags: string[],
) {
  const folder = await folderWithRole(client, role);
  const saved = await client.append(folder, content, flags);
  if (!saved) {
    throw new Error("The mail server refused to save the message");
  }
  return saved.uid ?? null;
}

// Only removes drafts, so nobody can delete other mail with it.
export async function removeDraft(client: ImapFlow, uid: number) {
  const folder = await folderWithRole(client, "drafts");
  await inFolder(client, folder, async () => {
    const message = await client.fetchOne(String(uid), { flags: true }, { uid: true });
    if (message && message.flags?.has("\\Draft")) {
      await client.messageDelete(String(uid), { uid: true });
    }
  });
}
