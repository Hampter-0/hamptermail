import type { MyMailbox } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useFolders } from "../hooks/useFolders.js";
import { AddFolderButton } from "./AddFolderButton.js";
import { FolderLink } from "./FolderLink.js";
import { UnreadBadge } from "./UnreadBadge.js";

interface MailboxNavProps {
  mailbox: MyMailbox;
  isOpen: boolean;
}

// One mailbox in the sidebar. The one you're in shows its folders.
export function MailboxNav({ mailbox, isOpen }: MailboxNavProps) {
  const { id, displayName, rights } = mailbox;
  const { data: folders = [] } = useFolders(id);
  const inboxUnread = folders.find(({ role }) => role === "inbox")?.unread ?? 0;

  if (!isOpen) {
    return (
      <Link
        to="/mail/$mailboxId"
        params={{ mailboxId: id }}
        search={{ folder: "INBOX" }}
        className="flex h-8 items-center gap-2.5 rounded-lg px-2 text-sm text-text-muted transition-colors hover:bg-white/5 hover:text-text"
      >
        <ChevronRight className="size-4 shrink-0" />
        <span className="truncate">{displayName}</span>
        <UnreadBadge count={inboxUnread} />
      </Link>
    );
  }
  return (
    <div>
      <div className="flex h-8 items-center gap-2.5 pl-2 text-sm font-medium">
        <ChevronDown className="size-4 shrink-0 text-text-muted" />
        <p className="mr-auto truncate">{displayName}</p>
        {rights.canManageFolders && <AddFolderButton mailboxId={id} folders={folders} />}
      </div>
      <nav aria-label={`Folders of ${displayName}`} className="flex flex-col gap-0.5 pl-3">
        {folders.map((folder) => (
          <FolderLink key={folder.path} mailboxId={id} folder={folder} />
        ))}
      </nav>
    </div>
  );
}
