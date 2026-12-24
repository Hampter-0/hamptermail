import type { Template } from "@hamptermail/shared";
import { Badge } from "../../../components/ui/Badge.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { htmlPreview } from "../../../lib/html.js";
import { TemplateActions } from "./TemplateActions.js";

interface TemplateRowProps {
  template: Template;
  owner: string;
}

export function TemplateRow({ template, owner }: TemplateRowProps) {
  return (
    <ListRow
      title={template.name}
      description={htmlPreview(template.html)}
      badges={<Badge>{owner}</Badge>}
      actions={template.canEdit && <TemplateActions template={template} />}
    />
  );
}
