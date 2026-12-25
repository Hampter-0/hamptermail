import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Switch } from "../../../components/ui/Switch.js";
import { allowPhoneNotifications } from "../../../lib/phone.js";
import { changeNotificationSettings } from "../notification-settings.js";

export function PhoneNotificationSwitch({ isOn }: { isOn: boolean }) {
  const [isBlocked, setIsBlocked] = useState(false);

  async function change(wanted: boolean) {
    setIsBlocked(false);
    if (!wanted) {
      changeNotificationSettings({ isOn: false });
      return;
    }
    const isAllowed = await allowPhoneNotifications();
    setIsBlocked(!isAllowed);
    changeNotificationSettings({ isOn: isAllowed });
  }

  return (
    <>
      <Switch
        label="Show notifications for new mail"
        checked={isOn}
        onChange={(event) => void change(event.target.checked)}
      />
      {isBlocked && (
        <Alert>
          Your phone blocks notifications from Hamptermail. Allow them in the settings of your
          phone, under Apps.
        </Alert>
      )}
    </>
  );
}
