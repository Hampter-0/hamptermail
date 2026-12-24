import type { MailFolder, MyMailbox } from "@hamptermail/shared";
import { useQueryClient } from "@tanstack/react-query";
import { Ellipsis, FolderX, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { DropdownMenu, type DropdownMenuItem } from "../../../components/ui/DropdownMenu.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import { folderProblem } from "../folder-problem.js";
import { mailKeys } from "../hooks/mail-keys.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { changeFolder, emptyFolder, removeFolder } from "../mail.api.js";
import { FolderDialog } from "./FolderDialog.js";

interface FolderMenuProps {
  mailbox: MyMailbox;
  folder: MailFolder;
  folders: MailFolder[];
  actions: MailActions;
  // Shows another folder, for when this one is gone or has another name.
  onOpen: (path: string) => void;
}

type FolderAction = "edit" | "remove" | "empty";

function actionsFor({ role }: MailFolder, { canDelete, canManageFolders }: MyMailbox["rights"]) {
  const possible: FolderAction[] = [];
  if (!role && canManageFolders) {
    possible.push("edit");
  }
  if (!role && canManageFolders && canDelete) {
    possible.push("remove");
  }
  if ((role === "trash" || role === "junk") && canDelete) {
    possible.push("empty");
  }
  return possible;
}

export function FolderMenu({ mailbox, folder, folders, actions, onOpen }: FolderMenuProps) {
  const client = useQueryClient();
  const [chosen, setChosen] = useState<FolderAction>();
  const location = { mailboxId: mailbox.id, folder: folder.path };
  const possible = actionsFor(folder, mailbox.rights);

  // This folder is still on screen for a moment, and asking for its mail again would fail.
  async function refreshFolders() {
    const lists = mailKeys.mailboxLists(mailbox.id);
    await client.invalidateQueries({ queryKey: lists, refetchType: "none" });
    await client.invalidateQueries({ queryKey: mailKeys.folders(mailbox.id) });
  }

  function close() {
    setChosen(undefined);
  }

  const looks = {
    edit: { label: "Rename or move", icon: <Pencil /> },
    remove: { label: "Remove folder", icon: <FolderX /> },
    empty: { label: `Empty ${folder.name}`, icon: <Trash2 /> },
  };
  const items: DropdownMenuItem[] = possible.map((action) => ({
    ...looks[action],
    onSelect: () => {
      setChosen(action);
    },
  }));

  if (items.length === 0) {
    return null;
  }
  return (
    <>
      <DropdownMenu
        side="bottom"
        keepFocus
        trigger={<IconButton label="Folder options" icon={<Ellipsis />} />}
        items={items}
      />
      {chosen === "edit" && (
        <FolderDialog
          folder={folder}
          folders={folders}
          onClose={close}
          onSave={async (input) => {
            const { path } = await changeFolder(location, input);
            onOpen(path);
            await refreshFolders();
          }}
        />
      )}
      {chosen === "remove" && (
        <ConfirmDialog
          title={`Remove ${folder.name}?`}
          description="Its mail goes to the trash. The folder disappears for everyone who uses this mailbox."
          submitLabel="Remove folder"
          failureText={folderProblem}
          onClose={close}
          onConfirm={async () => {
            await removeFolder(location);
            onOpen("INBOX");
            await refreshFolders();
          }}
        />
      )}
      {chosen === "empty" && (
        <ConfirmDialog
          title={`Empty ${folder.name}?`}
          description="Everything in it will be gone for everyone who uses this mailbox. You can't undo this."
          submitLabel="Delete everything"
          failureText={folderProblem}
          onClose={close}
          onConfirm={async () => {
            await emptyFolder(location);
            onOpen(folder.path);
            await actions.refresh();
          }}
        />
      )}
    </>
  );
}
