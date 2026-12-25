import type { MailAddress, OriginalMessage } from "@hamptermail/shared";
import type { ImapFlow } from "imapflow";
import { folderWithRole } from "./folder-with-role.js";
import { inFolder } from "./in-folder.js";
import { toAddresses } from "./message-list.js";
import { threadFields, threadOf } from "./thread-headers.js";

export interface StoredDraft {
  raw: Buffer;
  messageId: string;
  recipients: MailAddress[];
  original: OriginalMessage | null;
}

// Undefined when it's gone, or isn't a draft.
export async function readDraft(client: ImapFlow, uid: number): Promise<StoredDraft | undefined> {
  const folder = await folderWithRole(client, "drafts");
  return inFolder(client, folder, async () => {
    const fields = { source: true, envelope: true, flags: true, ...threadFields };
    const message = await client.fetchOne(String(uid), fields, { uid: true });
    if (!message || !message.source || !message.flags?.has("\\Draft")) {
      return undefined;
    }
    const { messageId, original } = threadOf(message);
    const { to, cc, bcc } = message.envelope ?? {};
    const recipients = [to, cc, bcc].flatMap((people) => toAddresses(people));
    return { raw: message.source, messageId: messageId ?? "", recipients, original };
  });
}
