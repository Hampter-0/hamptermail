import { useEffect } from "react";
import { checkMailOnPhone, isPhoneApp, setPhoneNotifications } from "../../../lib/phone.js";
import { useNotificationSettings } from "../notification-settings.js";

// Keeps the app up to date about what you want to hear. Returns a function that makes it look for
// new mail right away.
export function usePhoneNotifier() {
  const { isOn, muted } = useNotificationSettings();

  useEffect(() => {
    if (isPhoneApp()) {
      void setPhoneNotifications(isOn, muted);
    }
  }, [isOn, muted]);

  return () => {
    if (isPhoneApp() && isOn) {
      void checkMailOnPhone();
    }
  };
}
