import type { Mailbox, ManagedUser } from "@hamptermail/shared";
import { Badge } from "../../../components/ui/Badge.js";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { unlinkMailbox } from "../mailboxes.api.js";
import { AccessDialog } from "./AccessDialog.js";
import { EditMailboxDialog } from "./EditMailboxDialog.js";

function accessLabel(count: number) {
  if (count === 0) {
    return "Nobody has access";
  }
  if (count === 1) {
    return "1 user";
  }
  return `${String(count)} users`;
}

export function MailboxRow({ mailbox, users }: { mailbox: Mailbox; users: ManagedUser[] }) {
  return (
    <ListRow
      title={mailbox.displayName}
      description={mailbox.address}
      badges={<Badge>{accessLabel(mailbox.access.length)}</Badge>}
      actions={
        <>
          <AccessDialog mailbox={mailbox} users={users} />
          <EditMailboxDialog mailbox={mailbox} />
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
        </>
      }
    />
  );
}
