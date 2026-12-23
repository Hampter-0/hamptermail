import type { MailLoginFailure } from "@hamptermail/shared";

export class MailboxUnavailableError extends Error {
  constructor(readonly reason: MailLoginFailure) {
    super("Could not open the mailbox");
  }
}
