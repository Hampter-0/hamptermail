import type { MyMailbox } from "@hamptermail/shared";
import { Select } from "../../../components/ui/Select.js";

// Mailboxes are the ones you may share it with.
export function OwnerSelect({ mailboxes }: { mailboxes: MyMailbox[] }) {
  if (mailboxes.length === 0) {
    return null;
  }
  const owners = mailboxes.map(({ id, displayName }) => ({
    value: id,
    label: `Everyone in ${displayName}`,
  }));
  return (
    <Select
      label="Who can use it"
      name="mailboxId"
      options={[{ value: "", label: "Only me, in all my mailboxes" }, ...owners]}
    />
  );
}
