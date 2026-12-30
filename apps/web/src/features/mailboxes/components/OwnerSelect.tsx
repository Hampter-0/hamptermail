import type { MyMailbox } from "@hamptermail/shared";
import { Select } from "../../../components/ui/Select.js";
import { mailboxName } from "../mailbox-name.js";

// Mailboxes are the ones you may share it with.
export function OwnerSelect({ mailboxes }: { mailboxes: MyMailbox[] }) {
  if (mailboxes.length === 0) {
    return null;
  }
  const owners = mailboxes.map((mailbox) => ({
    value: mailbox.id,
    label: `Everyone in ${mailboxName(mailbox, mailboxes)}`,
  }));
  return (
    <Select
      label="Who can use it"
      name="mailboxId"
      options={[{ value: "", label: "Only me, in all my mailboxes" }, ...owners]}
    />
  );
}
