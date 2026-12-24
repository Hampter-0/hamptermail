import type { MyMailbox } from "@hamptermail/shared";
import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import type { Editor } from "@tiptap/react";
import { FileText } from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import { listTemplates } from "../../templates/templates.api.js";
import { fillVariables } from "../../templates/variables.js";

interface TemplateMenuProps {
  editor: Editor;
  mailbox: MyMailbox;
}

export function TemplateMenu({ editor, mailbox }: TemplateMenuProps) {
  const { user } = useRouteContext({ from: "/_app" });
  const { data = [] } = useQuery({ queryKey: ["templates"], queryFn: listTemplates });
  const usable = data.filter(({ mailboxId }) => mailboxId === null || mailboxId === mailbox.id);
  if (usable.length === 0) {
    return null;
  }
  return (
    <DropdownMenu
      side="bottom"
      keepFocus
      trigger={<IconButton label="Insert a template" icon={<FileText />} className="size-8" />}
      items={usable.map(({ id, name, html }) => ({
        id,
        label: name,
        icon: <FileText />,
        onSelect: () => {
          editor.chain().focus().insertContent(fillVariables(html, { user, mailbox })).run();
        },
      }))}
    />
  );
}
