import { X } from "lucide-react";
import { useEffect } from "react";
import { Button } from "../../../components/ui/Button.js";
import { IconButton } from "../../../components/ui/IconButton.js";
import type { MailNotice } from "../hooks/useMailActions.js";

const VISIBLE_MS = 10_000;

interface NoticeBarProps {
  notice: MailNotice;
  onDismiss: () => void;
}

export function NoticeBar({ notice, onDismiss }: NoticeBarProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => {
      clearTimeout(timer);
    };
    // Only a new notice starts the clock again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice]);

  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-4 z-30 mx-auto flex w-fit max-w-full items-center gap-1 rounded-lg border border-border bg-panel-raised py-1.5 pr-1.5 pl-4 text-sm shadow-xl shadow-black/40"
    >
      <span className="mr-2">{notice.text}</span>
      {notice.undo && (
        <Button variant="ghost" size="sm" className="text-accent-soft" onClick={notice.undo}>
          Undo
        </Button>
      )}
      <IconButton label="Dismiss" icon={<X />} onClick={onDismiss} />
    </div>
  );
}
