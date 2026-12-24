import { Button } from "../../../components/ui/Button.js";
import { List } from "../../../components/ui/List.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { LinkMailboxDialog } from "./LinkMailboxDialog.js";

export function UnlinkedAccounts({ addresses }: { addresses: string[] }) {
  if (addresses.length === 0) {
    return null;
  }
  return (
    <SettingsSection
      title="Not linked yet"
      description="These exist on your mail server, but you can't open them in Hamptermail."
    >
      <List label="Not linked yet" empty="">
        {addresses.map((address) => (
          <ListRow
            key={address}
            title={address}
            description="Link it with its mailbox password."
            actions={
              <LinkMailboxDialog
                address={address}
                trigger={
                  <Button variant="ghost" size="sm" aria-label={`Link ${address}`}>
                    Link
                  </Button>
                }
              />
            }
          />
        ))}
      </List>
    </SettingsSection>
  );
}
