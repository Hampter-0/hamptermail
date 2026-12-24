import { ApiError } from "../../lib/api.js";

const texts: Partial<Record<string, string>> = {
  UNKNOWN_DOMAIN: "Add this address's domain first, under Domains.",
  ALREADY_LINKED: "This mailbox is already linked.",
  ACCOUNT_EXISTS: "This mailbox already exists on the mail server. Link it instead.",
  IS_ALIAS: "This address is already an alias on the mail server.",
  CREATED_NOT_LINKED:
    "The mailbox was created on the mail server, but linking it didn't work yet. Reload this page and link it with the same password.",
  CHANGED_NOT_SAVED:
    "The mail server has the new password, but Hamptermail couldn't sign in with it yet. Save the same password again in a minute.",
  LAST_ACCOUNT: "Your mail server needs at least one mailbox, so the last one can't be deleted.",
  HAS_ALIASES: "Aliases on the mail server still send mail to this mailbox. Remove those first.",
  NOT_READY: "Hamptermail can't change the accounts on your mail server.",
  WRONG_PASSWORD: "The mail server didn't accept this address and password.",
  UNREACHABLE: "Could not reach the mail server. Check its address and IMAP port under Domains.",
  UNTRUSTED_CERTIFICATE:
    "The mail server's certificate isn't trusted. Fix it, or turn off the check under Domains.",
};

export function mailboxErrorText(error: unknown) {
  const fallback = "Could not save the mailbox. Try again.";
  if (error instanceof ApiError && error.code) {
    return texts[error.code] ?? fallback;
  }
  return fallback;
}
