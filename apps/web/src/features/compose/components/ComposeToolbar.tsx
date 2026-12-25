import { Paperclip, Send, Trash2, X } from "lucide-react";
import { useRef } from "react";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import { SendLaterMenu } from "../../schedule/components/SendLaterMenu.js";
import type { DraftStatus } from "../draft-saver.js";

const STATUS_TEXT: Record<DraftStatus, string> = {
  idle: "",
  saving: "Saving…",
  saved: "Draft saved",
  failed: "Could not save the draft",
};

interface ComposeToolbarProps {
  isSending: boolean;
  canSend: boolean;
  status: DraftStatus;
  onSend: () => void;
  onSendLater: (time: Date) => void;
  onAttach: (files: File[]) => void;
  onDiscard: () => Promise<void>;
  onClose: () => void;
}

export function ComposeToolbar({
  isSending,
  canSend,
  status,
  onSend,
  onSendLater,
  onAttach,
  onDiscard,
  onClose,
}: ComposeToolbarProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  let sendLabel = "Send";
  if (isSending) {
    sendLabel = "Sending…";
  }

  return (
    <div
      role="toolbar"
      aria-label="Compose"
      className="sticky top-0 z-10 flex items-center gap-1 border-b border-border bg-bg px-3 py-1.5 md:px-6"
    >
      <Button
        size="sm"
        className="mr-1"
        disabled={isSending || !canSend}
        title="Ctrl+Enter"
        onClick={onSend}
      >
        <Send />
        {sendLabel}
      </Button>
      <SendLaterMenu disabled={isSending || !canSend} onPick={onSendLater} />
      <input
        ref={fileInput}
        type="file"
        multiple
        hidden
        aria-label="Attachments"
        onChange={(event) => {
          onAttach([...(event.target.files ?? [])]);
          // So picking the same file again works.
          event.target.value = "";
        }}
      />
      <IconButton
        label="Attach files"
        icon={<Paperclip />}
        onClick={() => {
          fileInput.current?.click();
        }}
      />
      <ConfirmDialog
        title="Throw this message away?"
        description="The draft is deleted too. You can't undo this."
        submitLabel="Throw away"
        trigger={<IconButton label="Discard" icon={<Trash2 />} disabled={isSending} />}
        onConfirm={onDiscard}
      />
      <span role="status" className="mr-auto truncate pl-2 text-xs text-text-muted">
        {STATUS_TEXT[status]}
      </span>
      <IconButton label="Close and keep as draft" icon={<X />} onClick={onClose} />
    </div>
  );
}
