import type { MailboxRights, Message } from "@hamptermail/shared";
import { ArrowLeft, Star } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { cn } from "../../../lib/cn.js";
import { useFolders } from "../hooks/useFolders.js";
import type { MailActions } from "../hooks/useMailActions.js";
import type { MessageLocation } from "../mail.api.js";
import type { ComposeKind } from "../mail-search.js";
import { MoveActions } from "./MoveActions.js";
import { ReadToggle } from "./ReadToggle.js";
import { ReplyActions } from "./ReplyActions.js";

interface MessageToolbarProps {
  location: MessageLocation;
  message: Message;
  actions: MailActions;
  rights: MailboxRights;
  onCompose: (kind: ComposeKind) => void;
  onClose: () => void;
}

export function MessageToolbar({
  location: { mailboxId, folder, uid },
  message,
  actions,
  rights,
  onCompose,
  onClose,
}: MessageToolbarProps) {
  const { data: folders = [] } = useFolders(mailboxId);
  const { flagged } = message;
  const isDraft = folders.find(({ path }) => path === folder)?.role === "drafts";
  return (
    <div
      role="toolbar"
      aria-label="Message"
      className="flex items-center border-b border-border px-1 py-1.5 md:gap-1 md:px-6"
    >
      <IconButton
        label="Back to the list"
        icon={<ArrowLeft />}
        className="lg:hidden"
        onClick={onClose}
      />
      {rights.canSend && <ReplyActions message={message} isDraft={isDraft} onCompose={onCompose} />}
      {rights.canDelete && (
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
