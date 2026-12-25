import { Switch } from "../../../components/ui/Switch.js";
import { changeNotificationSettings } from "../notification-settings.js";

export function StayConnectedSwitch({ isOn }: { isOn: boolean }) {
  return (
    <Switch
      label="Show new mail right away"
      hint="Keeps the app connected to your server, with a quiet notification that says so. Without this your phone looks about every 15 minutes. Needs version 0.11 of the app or newer."
      checked={isOn}
      onChange={(event) => {
        changeNotificationSettings({ staysConnected: event.target.checked });
      }}
    />
  );
}
