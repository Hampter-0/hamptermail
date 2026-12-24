import type { MyMailbox } from "@hamptermail/shared";
import { Switch } from "../../../components/ui/Switch.js";
import { changeNotificationSettings } from "../notification-settings.js";

interface MailboxSwitchesProps {
  mailboxes: MyMailbox[];
  muted: string[];
}

export function MailboxSwitches({ mailboxes, muted }: MailboxSwitchesProps) {
  function change(mailboxId: string, isWanted: boolean) {
    const others = muted.filter((id) => id !== mailboxId);
    if (isWanted) {
      changeNotificationSettings({ muted: others });
      return;
    }
    changeNotificationSettings({ muted: [...others, mailboxId] });
  }

  return (
    <div role="group" aria-label="Mailboxes" className="space-y-4 border-t border-border pt-5">
      {mailboxes.map(({ id, displayName, address }) => (
        <Switch
          key={id}
          label={displayName}
          hint={address}
          checked={!muted.includes(id)}
          onChange={(event) => {
            change(id, event.target.checked);
          }}
        />
      ))}
    </div>
  );
}
