import type { Mailbox, ManagedUser } from "@hamptermail/shared";
import { ButtonLink } from "../../../components/ui/ButtonLink.js";
import { List } from "../../../components/ui/List.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { LinkMailboxDialog } from "./LinkMailboxDialog.js";
import { MailboxRow } from "./MailboxRow.js";

interface MailboxesPageProps {
  mailboxes: Mailbox[];
  users: ManagedUser[];
  hasDomains: boolean;
}

export function MailboxesPage({ mailboxes, users, hasDomains }: MailboxesPageProps) {
  let action = <LinkMailboxDialog />;
  let empty = "No mailboxes yet.";
  if (!hasDomains) {
    action = (
      <ButtonLink to="/settings/domains" size="sm">
        Add a domain first
      </ButtonLink>
    );
    empty = "Hamptermail needs to know your mail server before you can link mailboxes.";
  }

  return (
    <SettingsSection
      title="Mailboxes"
      description="Accounts on your mail server, and who can use them."
      action={action}
    >
      <List label="Mailboxes" empty={empty}>
        {mailboxes.map((mailbox) => (
          <MailboxRow key={mailbox.id} mailbox={mailbox} users={users} />
        ))}
      </List>
    </SettingsSection>
  );
}
