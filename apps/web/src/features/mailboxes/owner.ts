import type { MyMailbox } from "@hamptermail/shared";
import { formValues } from "../../lib/form.js";
import { mailboxName } from "./mailbox-name.js";

// For things that are either your own or shared with everyone in a mailbox.
export function readWithOwner(form: HTMLFormElement) {
  const values = formValues(form);
  // An empty choice means just you.
  if (!values.mailboxId) {
    return { ...values, mailboxId: null };
  }
  return values;
}

export function ownerName(mailboxId: string | null, mailboxes: MyMailbox[]) {
  if (mailboxId === null) {
    return "Only me";
  }
  const mailbox = mailboxes.find(({ id }) => id === mailboxId);
  if (!mailbox) {
    return "Shared";
  }
  return mailboxName(mailbox, mailboxes);
}
