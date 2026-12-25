import type { MailboxRights, Message } from "@hamptermail/shared";
import { ArrowLeft, Star } from "lucide-react";
import { IconButton } from "../../../components/ui/IconButton.js";
import { cn } from "../../../lib/cn.js";
import { usePreferences } from "../../preferences/hooks/usePreferences.js";
import { useFolders } from "../hooks/useFolders.js";
import type { MailActions } from "../hooks/useMailActions.js";
import type { MessageLocation } from "../mail.api.js";
import type { ComposeKind } from "../mail-search.js";
import { MoveActions } from "./MoveActions.js";
import { PrintButton } from "./PrintButton.js";
import { ReadToggle } from "./ReadToggle.js";
import { ReplyActions } from "./ReplyActions.js";

interface MessageToolbarProps {
  location: MessageLocation;
  message: Message;
  actions: MailActions;
  rights: MailboxRights;
  showsImages: boolean;
  onCompose: (kind: ComposeKind) => void;
  onClose: () => void;
}

export function MessageToolbar({
  location: { mailboxId, folder, uid },
  message,
  actions,
  rights,
  showsImages,
  onCompose,
  onClose,
}: MessageToolbarProps) {
  const { data: folders = [] } = useFolders(mailboxId);
  const { readingPane } = usePreferences();
  const { flagged, seen: isRead } = message;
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
        className={cn(readingPane === "right" && "lg:hidden")}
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
        data-shortcut="s"
        onClick={() => {
          actions.changeFlags([uid], { flagged: !flagged });
        }}
      />
      <ReadToggle
        hasUnread={!isRead}
        onChange={(seen) => {
          actions.changeFlags([uid], { seen });
          if (!seen) {
            onClose();
          }
        }}
      />
      <PrintButton message={message} showsImages={showsImages} />
    </div>
  );
}
