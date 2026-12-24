import type { MailFolder } from "@hamptermail/shared";
import { useQueryClient } from "@tanstack/react-query";
import { FolderPlus } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { mailKeys } from "../hooks/mail-keys.js";
import { createFolder } from "../mail.api.js";
import { FolderDialog } from "./FolderDialog.js";

export function AddFolderButton({
  mailboxId,
  folders,
}: {
  mailboxId: string;
  folders: MailFolder[];
}) {
  const client = useQueryClient();
  return (
    <FolderDialog
      folders={folders}
      trigger={<IconButton label="Add folder" icon={<FolderPlus />} className="size-8" />}
      onSave={async (input) => {
        await createFolder(mailboxId, input);
        await client.invalidateQueries({ queryKey: mailKeys.folders(mailboxId) });
      }}
    />
  );
}
