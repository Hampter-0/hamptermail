import type { Mailbox, ManagedUser, ServerAccounts } from "@hamptermail/shared";
import { ButtonLink } from "../../../components/ui/ButtonLink.js";
import { List } from "../../../components/ui/List.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { MailboxActions } from "./MailboxActions.js";
import { MailboxRow } from "./MailboxRow.js";
import { ServerAccountsProblem } from "./ServerAccountsProblem.js";
import { UnlinkedAccounts } from "./UnlinkedAccounts.js";

interface MailboxesPageProps {
  mailboxes: Mailbox[];
  users: ManagedUser[];
  serverAccounts: ServerAccounts;
  hasDomains: boolean;
}

export function MailboxesPage({
  mailboxes,
  users,
  serverAccounts,
  hasDomains,
}: MailboxesPageProps) {
  const { status, addresses } = serverAccounts;
  const linked = mailboxes.map(({ address }) => address);
  let unlinked = addresses.filter((address) => !linked.includes(address));
  let action = <MailboxActions canCreate={status === "ready"} />;
  let empty = "No mailboxes yet.";
  if (!hasDomains) {
    action = (
      <ButtonLink to="/settings/domains" size="sm">
        Add a domain first
      </ButtonLink>
    );
    empty = "Hamptermail needs to know your mail server before you can link mailboxes.";
    unlinked = [];
  }

  return (
    <div className="space-y-8">
      <ServerAccountsProblem status={status} />
      <SettingsSection
        title="Mailboxes"
        description="Accounts on your mail server, and who can use them."
        action={action}
      >
        <List label="Mailboxes" empty={empty}>
          {mailboxes.map((mailbox) => (
            <MailboxRow
              key={mailbox.id}
              mailbox={mailbox}
              users={users}
              managed={addresses.includes(mailbox.address)}
            />
          ))}
        </List>
      </SettingsSection>
      <UnlinkedAccounts addresses={unlinked} />
    </div>
  );
}
