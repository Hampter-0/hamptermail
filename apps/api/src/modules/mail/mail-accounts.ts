import type { SecretBox } from "../../lib/secret-box.js";
import type { MailboxRights } from "@hamptermail/shared";
import type { MailboxesRepository, ReadableMailbox } from "../mailboxes/mailboxes.repository.js";
import type { MailAccount } from "./imap-pool.js";
import { MailboxUnavailableError } from "./mailbox-unavailable-error.js";
import { NoPermissionError } from "./no-permission-error.js";

export interface MailReader {
  mailboxId: string;
  userId: string;
}

export interface MailAccounts {
  // Undefined when the mailbox doesn't exist, or this user has no access to it.
  find: (
    reader: MailReader,
    ...neededRights: (keyof MailboxRights)[]
  ) => Promise<MailAccount | undefined>;
}

interface MailAccountsDeps {
  mailboxes: Pick<MailboxesRepository, "findReadable">;
  passwords: SecretBox;
}

export function createMailAccounts({ mailboxes, passwords }: MailAccountsDeps): MailAccounts {
  function passwordOf({ encryptedPassword, address }: ReadableMailbox) {
    try {
      return passwords.decrypt(encryptedPassword, address);
    } catch {
      // Happens after AUTH_SECRET changed. Entering the password again fixes it.
      throw new MailboxUnavailableError("WRONG_PASSWORD");
    }
  }

  return {
    find: async ({ mailboxId, userId }, ...neededRights) => {
      const mailbox = await mailboxes.findReadable(mailboxId, userId);
      if (!mailbox) {
        return undefined;
      }
      if (neededRights.some((right) => !mailbox[right])) {
        throw new NoPermissionError();
      }
      const { id, address, displayName, server } = mailbox;
      return {
        id,
        displayName,
        server,
        credentials: { address, password: passwordOf(mailbox) },
      };
    },
  };
}
