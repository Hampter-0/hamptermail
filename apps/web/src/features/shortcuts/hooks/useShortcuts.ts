import { useEffect, useEffectEvent } from "react";
import { isShortcut, pressButton } from "../shortcuts.js";

type ShortcutActions = Partial<Record<string, () => void>>;

// Keys that aren't in actions press the button with that data-shortcut.
export function useShortcuts(isOn: boolean, actions: ShortcutActions) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (!isShortcut(event)) {
      return;
    }
    const action = actions[event.key];
    if (action) {
      event.preventDefault();
      action();
      return;
    }
    // Holding a key down shouldn't delete everything.
    if (!event.repeat && pressButton(event.key)) {
      event.preventDefault();
    }
  });

  useEffect(() => {
    if (!isOn) {
      return;
    }
    window.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOn]);
}
