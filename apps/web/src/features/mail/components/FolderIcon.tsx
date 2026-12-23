import type { FolderRole } from "@hamptermail/shared";
import { Archive, FileText, Folder, Inbox, Send, ShieldAlert, Trash2 } from "lucide-react";

const icons = {
  inbox: Inbox,
  sent: Send,
  drafts: FileText,
  archive: Archive,
  junk: ShieldAlert,
  trash: Trash2,
};

export function FolderIcon({ role }: { role: FolderRole | null }) {
  if (!role) {
    return <Folder />;
  }
  const Icon = icons[role];
  return <Icon />;
}
