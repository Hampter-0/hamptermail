import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Switch } from "../../../components/ui/Switch.js";
import { showNotification } from "../browser-notifications.js";
import { changeNotificationSettings } from "../notification-settings.js";

const BLOCKED =
  "Your browser blocks notifications from this site. Allow them in the site settings, next to the address.";
const FAILED = "This browser can't show notifications from a website.";

async function findProblem() {
  if ((await Notification.requestPermission()) !== "granted") {
    return BLOCKED;
  }
  const wasShown = showNotification({
    title: "Notifications are on",
    body: "This is what new mail will look like.",
    tag: "test",
  });
  if (!wasShown) {
    return FAILED;
  }
  return undefined;
}

export function NotificationSwitch({ isOn }: { isOn: boolean }) {
  const [problem, setProblem] = useState<string>();
  // You can take the permission back in the browser at any time.
  const isAllowed = Notification.permission === "granted";

  async function change(wanted: boolean) {
    setProblem(undefined);
    if (!wanted) {
      changeNotificationSettings({ isOn: false });
      return;
    }
    const found = await findProblem();
    setProblem(found);
    changeNotificationSettings({ isOn: !found });
  }

  return (
    <>
      <Switch
        label="Show notifications for new mail"
        hint="Works as long as Hamptermail is open in a tab."
        checked={isOn && isAllowed}
        onChange={(event) => void change(event.target.checked)}
      />
      {problem && <Alert>{problem}</Alert>}
    </>
  );
}
