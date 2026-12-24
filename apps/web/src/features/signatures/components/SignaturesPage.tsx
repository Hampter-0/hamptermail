import type { MyMailbox } from "@hamptermail/shared";
import { List } from "../../../components/ui/List.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { SignatureRow } from "./SignatureRow.js";

export function SignaturesPage({ mailboxes }: { mailboxes: MyMailbox[] }) {
  const manageable = mailboxes.filter(({ rights }) => rights.canManageSettings);
  return (
    <SettingsSection
      title="Signatures"
      description="Goes under every new message, reply and forward from a mailbox."
    >
      <List label="Signatures" empty="There are no mailboxes you can change the signature of.">
        {manageable.map((mailbox) => (
          <SignatureRow key={mailbox.id} mailbox={mailbox} />
        ))}
      </List>
    </SettingsSection>
  );
}
