import { useEffect, useEffectEvent } from "react";
import { usePreferences } from "../../preferences/hooks/usePreferences.js";

const LATER_MS = 5000;

// Runs once for an opened message, or "Mark as unread" would be undone right away.
export function useMarkRead(isUnread: boolean, onRead: () => void) {
  const { markRead } = usePreferences();
  const mark = useEffectEvent(() => {
    if (isUnread) {
      onRead();
    }
  });

  useEffect(() => {
    if (markRead === "now") {
      mark();
    }
    if (markRead !== "later") {
      return;
    }
    const timer = setTimeout(() => {
      mark();
    }, LATER_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [markRead]);
}
