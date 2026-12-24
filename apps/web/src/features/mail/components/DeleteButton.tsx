import type { FolderRole } from "@hamptermail/shared";
import { Trash2 } from "lucide-react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { IconButton } from "../../../components/ui/IconButton.js";

interface DeleteButtonProps {
  folderRole: FolderRole | null;
  onTrash: () => void;
  onDeleteForever: () => Promise<void>;
}

export function DeleteButton({ folderRole, onTrash, onDeleteForever }: DeleteButtonProps) {
  if (folderRole !== "trash") {
    return <IconButton label="Delete" icon={<Trash2 />} data-shortcut="#" onClick={onTrash} />;
  }
  return (
    <ConfirmDialog
      title="Delete forever?"
      description="It will be gone for everyone who uses this mailbox. You can't undo this."
      submitLabel="Delete forever"
      trigger={<IconButton label="Delete forever" icon={<Trash2 />} data-shortcut="#" />}
      onConfirm={onDeleteForever}
    />
  );
}
