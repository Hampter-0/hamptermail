import { useState } from "react";

const STORAGE_KEY = "hamptermail-group-conversations";

// Whether the list shows conversations. Remembered in this browser.
export function useGrouping() {
  const [isGrouped, setIsGrouped] = useState(() => localStorage.getItem(STORAGE_KEY) !== "off");
  return {
    isGrouped,
    toggle: () => {
      if (isGrouped) {
        localStorage.setItem(STORAGE_KEY, "off");
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
      setIsGrouped(!isGrouped);
    },
  };
}
