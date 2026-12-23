import type { Domain } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { List } from "../../../components/ui/List.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { DomainDialog } from "./DomainDialog.js";
import { DomainRow } from "./DomainRow.js";

export function DomainsPage({ domains }: { domains: Domain[] }) {
  return (
    <SettingsSection
      title="Domains"
      description="Which mail server handles which domain."
      action={
        <DomainDialog copyFrom={domains[0]} trigger={<Button size="sm">Add domain</Button>} />
      }
    >
      <List label="Domains" empty="No domains yet. Add one to start linking mailboxes.">
        {domains.map((domain) => (
          <DomainRow key={domain.id} domain={domain} />
        ))}
      </List>
    </SettingsSection>
  );
}
