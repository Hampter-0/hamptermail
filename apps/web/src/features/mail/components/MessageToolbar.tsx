import type { Message } from "@hamptermail/shared";
import { ArrowLeft, Star } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { cn } from "../../../lib/cn.js";
import { useFolders } from "../hooks/useFolders.js";
import type { MailActions } from "../hooks/useMailActions.js";
import type { MessageLocation } from "../mail.api.js";
import { MoveActions } from "./MoveActions.js";
import { ReadToggle } from "./ReadToggle.js";

interface MessageToolbarProps {
  location: MessageLocation;
  message: Message;
  actions: MailActions;
  canMove: boolean;
  onClose: () => void;
}

export function MessageToolbar({
  location: { mailboxId, folder, uid },
  message: { flagged },
  actions,
  canMove,
  onClose,
}: MessageToolbarProps) {
  const { data: folders = [] } = useFolders(mailboxId);
  return (
    <div
      role="toolbar"
      aria-label="Message"
      className="flex items-center gap-1 border-b border-border px-3 py-1.5 md:px-6"
    >
      <IconButton
        label="Back to the list"
        icon={<ArrowLeft />}
        className="lg:hidden"
        onClick={onClose}
      />
      {canMove && (
        <MoveActions uids={[uid]} folders={folders} currentFolder={folder} actions={actions} />
      )}
      <IconButton
        label="Star"
        icon={<Star className={cn(flagged && "fill-accent-soft text-accent-soft")} />}
        aria-pressed={flagged}
        onClick={() => {
          actions.changeFlags([uid], { flagged: !flagged });
        }}
      />
      <ReadToggle
        hasUnread={false}
        onChange={(seen) => {
          actions.changeFlags([uid], { seen });
          onClose();
        }}
      />
    </div>
  );
}
