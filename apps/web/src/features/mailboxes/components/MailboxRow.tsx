import type { Mailbox, ManagedUser } from "@hamptermail/shared";
import { Badge } from "../../../components/ui/Badge.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { AccessDialog } from "./AccessDialog.js";
import { DeleteMailboxDialog } from "./DeleteMailboxDialog.js";
import { EditMailboxDialog } from "./EditMailboxDialog.js";
import { UnlinkMailboxDialog } from "./UnlinkMailboxDialog.js";

function accessLabel(count: number) {
  if (count === 0) {
    return "Nobody has access";
  }
  if (count === 1) {
    return "1 user";
  }
  return `${String(count)} users`;
}

interface MailboxRowProps {
  mailbox: Mailbox;
  users: ManagedUser[];
  managed: boolean;
}

export function MailboxRow({ mailbox, users, managed }: MailboxRowProps) {
  return (
    <ListRow
      title={mailbox.displayName}
      description={mailbox.address}
      badges={<Badge>{accessLabel(mailbox.access.length)}</Badge>}
      actions={
        <>
          <AccessDialog mailbox={mailbox} users={users} />
          <EditMailboxDialog mailbox={mailbox} managed={managed} />
          <UnlinkMailboxDialog mailbox={mailbox} />
          {managed && <DeleteMailboxDialog mailbox={mailbox} />}
        </>
      }
    />
  );
}
