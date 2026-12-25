import { useEffect } from "react";
import { checkMailOnPhone, isPhoneApp, setPhoneNotifications } from "../../../lib/phone.js";
import { useNotificationSettings } from "../notification-settings.js";

// Keeps the app up to date about what you want to hear. Returns a function that makes it look for
// new mail right away.
export function usePhoneNotifier() {
  const { isOn, muted, staysConnected } = useNotificationSettings();
  // As text, because the list is a new one every time.
  const mutedIds = muted.join(",");

  useEffect(() => {
    if (isPhoneApp()) {
      const ids = mutedIds.split(",").filter(Boolean);
      void setPhoneNotifications({ isOn, staysConnected, muted: ids });
    }
  }, [isOn, staysConnected, mutedIds]);

  return () => {
    if (isPhoneApp() && isOn) {
      void checkMailOnPhone();
    }
  };
}
