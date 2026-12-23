import { ApiError } from "../../lib/api.js";

const texts: Partial<Record<string, string>> = {
  UNKNOWN_DOMAIN: "Add this address's domain first, under Domains.",
  ALREADY_LINKED: "This mailbox is already linked.",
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
