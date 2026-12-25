import type { MyMailbox } from "@hamptermail/shared";
import { Inbox, PenLine } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";

interface NewMessageButtonProps {
  mailboxes: MyMailbox[];
  onChoose: (mailboxId: string) => void;
}

// Asks which mailbox it should come from, because here you're in all of them.
export function NewMessageButton({ mailboxes, onChoose }: NewMessageButtonProps) {
  const senders = mailboxes.filter(({ rights }) => rights.canSend);
  if (senders.length === 0) {
    return null;
  }
  return (
    <DropdownMenu
      side="bottom"
      keepFocus
      header={<p className="text-xs text-text-muted">Send from</p>}
      trigger={
        <Button size="sm" data-shortcut="c">
          <PenLine />
          New
        </Button>
      }
      items={senders.map(({ id, address }) => ({
        id,
        label: address,
        icon: <Inbox />,
        onSelect: () => {
          onChoose(id);
        },
      }))}
    />
  );
}
