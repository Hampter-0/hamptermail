import { Button } from "../../../components/ui/Button.js";
import { CreateMailboxDialog } from "./CreateMailboxDialog.js";
import { LinkMailboxDialog } from "./LinkMailboxDialog.js";

export function MailboxActions({ canCreate }: { canCreate: boolean }) {
  if (!canCreate) {
    return <LinkMailboxDialog trigger={<Button size="sm">Link mailbox</Button>} />;
  }
  return (
    <div className="flex gap-2">
      <LinkMailboxDialog
        trigger={
          <Button variant="secondary" size="sm">
            Link mailbox
          </Button>
        }
      />
      <CreateMailboxDialog />
    </div>
  );
}
