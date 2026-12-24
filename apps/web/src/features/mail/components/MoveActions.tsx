import type { FolderRole, MailFolder } from "@hamptermail/shared";
import { Archive, Inbox, ShieldAlert } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { DeleteButton } from "./DeleteButton.js";
import { MoveMenu } from "./MoveMenu.js";

interface MoveActionsProps {
  uids: number[];
  folders: MailFolder[];
  currentFolder: string;
  actions: MailActions;
}

const NOT_ARCHIVED_FROM = new Set<FolderRole | null>(["archive", "trash", "drafts", "junk"]);
const NEVER_SPAM = new Set<FolderRole | null>(["junk", "sent", "drafts"]);

// The buttons that take messages out of this folder, for one message or a selection.
export function MoveActions({ uids, folders, currentFolder, actions }: MoveActionsProps) {
  const role = folders.find(({ path }) => path === currentFolder)?.role ?? null;
  return (
    <>
      {role === "junk" && (
        <IconButton
          label="Not spam"
          icon={<Inbox />}
          onClick={() => {
            actions.move(uids, { role: "inbox" }, "Inbox");
          }}
        />
      )}
      {!NOT_ARCHIVED_FROM.has(role) && (
        <IconButton
          label="Archive"
          icon={<Archive />}
          data-shortcut="e"
          onClick={() => {
            actions.move(uids, { role: "archive" }, "Archive");
          }}
        />
      )}
      {!NEVER_SPAM.has(role) && (
        <IconButton
          label="Mark as spam"
          icon={<ShieldAlert />}
          data-shortcut="!"
          onClick={() => {
            actions.move(uids, { role: "junk" }, "Junk");
          }}
        />
      )}
      <MoveMenu
        folders={folders}
        currentFolder={currentFolder}
        onMove={(target, label) => {
          actions.move(uids, target, label);
        }}
      />
      <DeleteButton
        folderRole={role}
        onTrash={() => {
          actions.move(uids, { role: "trash" }, "Trash");
        }}
        onDeleteForever={() => actions.deleteForever(uids)}
      />
    </>
  );
}
