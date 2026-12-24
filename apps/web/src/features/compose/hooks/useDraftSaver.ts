import type { OutgoingMessage } from "@hamptermail/shared";
import { useEffect, useState } from "react";
import { createDraftSaver, type DraftStatus } from "../draft-saver.js";

interface DraftOptions {
  draftUid: number | null;
  save: (message: OutgoingMessage) => Promise<number | null>;
  // When you left with something unsaved, and it was saved after all.
  onSavedLate: () => void;
}

export function useDraftSaver({ draftUid, save, onSavedLate }: DraftOptions) {
  const [status, setStatus] = useState<DraftStatus>("idle");
  const [saver] = useState(() => createDraftSaver({ draftUid, save, onStatus: setStatus }));

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (saver.hasUnsaved()) {
        event.preventDefault();
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (saver.hasUnsaved()) {
        void saver.flush().then(onSavedLate);
      }
    };
    // Only when you leave, not every time the parent renders.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saver]);

  return { status, saver };
}
