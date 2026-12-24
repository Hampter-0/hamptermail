import type { Mailbox } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { unlinkMailbox } from "../mailboxes.api.js";

export function UnlinkMailboxDialog({ mailbox }: { mailbox: Mailbox }) {
  return (
    <ConfirmDialog
      title={`Unlink ${mailbox.address}?`}
      description="Nobody can open it in Hamptermail anymore. The mailbox and its mail stay on the mail server."
      submitLabel="Unlink mailbox"
      onConfirm={() => unlinkMailbox(mailbox.id)}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Unlink ${mailbox.displayName}`}>
          Unlink
        </Button>
      }
    />
  );
}
