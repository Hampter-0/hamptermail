import { X } from "lucide-react";
import { useEffect, useEffectEvent } from "react";
import { Button } from "../../../components/ui/Button.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import type { OutboxItem } from "../outbox-context.js";

const VISIBLE_MS = 5000;

interface OutboxNoticeProps {
  item: OutboxItem;
  onUndo: () => void;
  onOpenDraft: () => void;
  onDismiss: () => void;
}

export function OutboxNotice({ item, onUndo, onOpenDraft, onDismiss }: OutboxNoticeProps) {
  const { state, text, canUndo } = item;
  const dismiss = useEffectEvent(onDismiss);

  // Something that went wrong stays until you've seen it.
  useEffect(() => {
    if (state !== "sent") {
      return;
    }
    const timer = setTimeout(() => {
      dismiss();
    }, VISIBLE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [state]);

  return (
    <div
      role="status"
      className="flex min-h-11 w-fit max-w-full items-center gap-1 rounded-lg border border-border bg-panel-raised py-1.5 pr-1.5 pl-4 text-sm shadow-xl shadow-black/40"
    >
      <span className="mr-2">{text}</span>
      {canUndo && (
        <Button variant="ghost" size="sm" className="text-accent-soft" onClick={onUndo}>
          Undo
        </Button>
      )}
      {state === "failed" && (
        <Button variant="ghost" size="sm" className="text-accent-soft" onClick={onOpenDraft}>
          Open draft
        </Button>
      )}
      {state !== "waiting" && <IconButton label="Dismiss" icon={<X />} onClick={onDismiss} />}
    </div>
  );
}
