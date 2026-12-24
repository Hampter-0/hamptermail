import type { MyMailbox } from "@hamptermail/shared";
import { useState, type ReactNode } from "react";
import { Select } from "../../../components/ui/Select.js";
import { MailboxFilters, type FilterPageProps } from "./MailboxFilters.js";

interface FilterMailboxPageProps {
  mailboxes: MyMailbox[];
  children: (props: FilterPageProps) => ReactNode;
}

// Filters and out of office both belong to one mailbox, so first you choose which.
export function FilterMailboxPage({ mailboxes, children }: FilterMailboxPageProps) {
  const manageable = mailboxes.filter(({ rights }) => rights.canManageSettings);
  const [chosen, setChosen] = useState("");
  const mailbox = manageable.find(({ id }) => id === chosen) ?? manageable[0];

  if (!mailbox) {
    return (
      <p className="text-sm text-text-muted">
        There are no mailboxes you can change the settings of.
      </p>
    );
  }
  return (
    <div className="space-y-6">
      {manageable.length > 1 && (
        <Select
          label="Mailbox"
          value={mailbox.id}
          options={manageable.map(({ id, displayName, address }) => ({
            value: id,
            label: `${displayName} (${address})`,
          }))}
          onChange={(event) => {
            setChosen(event.target.value);
          }}
        />
      )}
      <MailboxFilters key={mailbox.id} mailbox={mailbox}>
        {children}
      </MailboxFilters>
    </div>
  );
}
