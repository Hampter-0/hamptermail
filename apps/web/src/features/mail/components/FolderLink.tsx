import type { MailFolder } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { navItemClasses } from "../../../components/ui/nav-item-classes.js";
import { cn } from "../../../lib/cn.js";
import { folderLabel } from "../format.js";
import { useFolderDrop } from "../hooks/useFolderDrop.js";
import { FolderIcon } from "./FolderIcon.js";
import { UnreadBadge } from "./UnreadBadge.js";

const INDENT_PX = 14;
const BASE_PADDING_PX = 8;

// Nobody waits for an answer to what's in these.
const QUIET_ROLES = new Set(["sent", "drafts", "trash"]);

function unreadToShow({ role, unread }: MailFolder) {
  if (role && QUIET_ROLES.has(role)) {
    return 0;
  }
  return unread;
}

export function FolderLink({ mailboxId, folder }: { mailboxId: string; folder: MailFolder }) {
  const { isOver, handlers } = useFolderDrop(mailboxId, folder);
  const style = { paddingLeft: BASE_PADDING_PX + folder.depth * INDENT_PX };
  const content = (
    <>
      <FolderIcon role={folder.role} />
      <span className="truncate">{folderLabel(folder)}</span>
    </>
  );
  if (!folder.selectable) {
    return (
      <span
        style={style}
        className="flex h-8 items-center gap-2.5 px-2 text-sm text-text-muted/70 [&_svg]:size-4"
      >
        {content}
      </span>
    );
  }
  return (
    <Link
      to="/mail/$mailboxId"
      params={{ mailboxId }}
      search={{ folder: folder.path }}
      style={style}
      className={cn(navItemClasses, isOver && "bg-accent/25 text-text ring-1 ring-accent")}
      draggable={false}
      {...handlers}
    >
      {content}
      <UnreadBadge count={unreadToShow(folder)} />
    </Link>
  );
}
