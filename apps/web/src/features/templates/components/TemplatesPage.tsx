import type { MyMailbox, Template } from "@hamptermail/shared";
import { List } from "../../../components/ui/List.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { ownerName } from "../../mailboxes/owner.js";
import { AddTemplateDialog } from "./AddTemplateDialog.js";
import { TemplateRow } from "./TemplateRow.js";

interface TemplatesPageProps {
  templates: Template[];
  mailboxes: MyMailbox[];
}

export function TemplatesPage({ templates, mailboxes }: TemplatesPageProps) {
  const manageable = mailboxes.filter(({ rights }) => rights.canManageSettings);
  return (
    <SettingsSection
      title="Templates"
      description="Texts you send often, to insert while writing."
      action={<AddTemplateDialog mailboxes={manageable} />}
    >
      <List label="Templates" empty="No templates yet.">
        {templates.map((template) => (
          <TemplateRow
            key={template.id}
            template={template}
            owner={ownerName(template.mailboxId, mailboxes)}
          />
        ))}
      </List>
    </SettingsSection>
  );
}
