import type { Mailbox } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { mailboxErrorText } from "../mailbox-errors.js";
import { deleteServerAccount } from "../server-accounts.api.js";

export function DeleteMailboxDialog({ mailbox }: { mailbox: Mailbox }) {
  return (
    <ConfirmDialog
      title={`Delete ${mailbox.address}?`}
      description="Nobody can sign in to it anymore, and new mail to this address is refused. The mail it already has stays in the files of your mail server: create the same address again to get it back."
      submitLabel="Delete mailbox"
      failureText={mailboxErrorText}
      onConfirm={() => deleteServerAccount(mailbox.id)}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Delete ${mailbox.displayName}`}>
          Delete
        </Button>
      }
    />
  );
}
