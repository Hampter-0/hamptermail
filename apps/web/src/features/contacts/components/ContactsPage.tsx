import type { Contact, MyMailbox } from "@hamptermail/shared";
import { useState } from "react";
import { Badge } from "../../../components/ui/Badge.js";
import { Input } from "../../../components/ui/Input.js";
import { List } from "../../../components/ui/List.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { PageHeader } from "../../../components/ui/PageHeader.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { ownerName } from "../../mailboxes/owner.js";
import { AddContactDialog } from "./AddContactDialog.js";
import { ContactActions } from "./ContactActions.js";
import { ExportContactsDialog } from "./ExportContactsDialog.js";
import { ImportContactsDialog } from "./ImportContactsDialog.js";

interface ContactsPageProps {
  contacts: Contact[];
  mailboxes: MyMailbox[];
}

function matches({ name, address }: Contact, search: string) {
  return `${name} ${address}`.toLowerCase().includes(search.trim().toLowerCase());
}

export function ContactsPage({ contacts, mailboxes }: ContactsPageProps) {
  const [search, setSearch] = useState("");
  const writable = mailboxes.filter(({ rights }) => rights.canSend);
  const shown = contacts.filter((contact) => matches(contact, search));
  let empty = "No contacts yet.";
  if (contacts.length > 0) {
    empty = "Nobody found.";
  }

  return (
    <>
      <PageHeader title="Contacts" />
      <div className="max-w-3xl space-y-6 px-6 pb-8 md:px-10">
        <Input
          type="search"
          aria-label="Search contacts"
          placeholder="Search contacts"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
          }}
        />
        <SettingsSection
          title="Address book"
          description="People you already wrote to are suggested without being in here."
          action={
            <div className="flex flex-wrap gap-2">
              <ImportContactsDialog mailboxes={writable} />
              {contacts.length > 0 && (
                <ExportContactsDialog contacts={contacts} mailboxes={mailboxes} />
              )}
              <AddContactDialog mailboxes={writable} />
            </div>
          }
        >
          <List label="Contacts" empty={empty}>
            {shown.map((contact) => (
              <ListRow
                key={contact.id}
                title={contact.name}
                description={contact.address}
                badges={<Badge>{ownerName(contact.mailboxId, mailboxes)}</Badge>}
                actions={contact.canEdit && <ContactActions contact={contact} />}
              />
            ))}
          </List>
        </SettingsSection>
      </div>
    </>
  );
}
