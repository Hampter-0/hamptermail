import type { MailFolder, MoveTarget } from "@hamptermail/shared";
import { FolderInput } from "lucide-react";
import { DropdownMenu } from "../../../components/ui/DropdownMenu.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import { folderLabel } from "../format.js";
import { FolderIcon } from "./FolderIcon.js";

interface MoveMenuProps {
  folders: MailFolder[];
  currentFolder: string;
  onMove: (target: MoveTarget, label: string) => void;
}

export function MoveMenu({ folders, currentFolder, onMove }: MoveMenuProps) {
  const targets = folders.filter(({ path, selectable }) => selectable && path !== currentFolder);
  return (
    <DropdownMenu
      side="bottom"
      trigger={<IconButton label="Move to a folder" icon={<FolderInput />} />}
      items={targets.map((folder) => ({
        id: folder.path,
        label: folderLabel(folder),
        icon: <FolderIcon role={folder.role} />,
        onSelect: () => {
          onMove({ folder: folder.path }, folderLabel(folder));
        },
      }))}
    />
  );
}
