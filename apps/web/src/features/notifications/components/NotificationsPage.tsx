import type { MyMailbox } from "@hamptermail/shared";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { isPhoneApp } from "../../../lib/phone.js";
import { canNotify } from "../browser-notifications.js";
import { usePhoneGetsPush } from "../hooks/usePhoneGetsPush.js";
import { useNotificationSettings } from "../notification-settings.js";
import { MailboxSwitches } from "./MailboxSwitches.js";
import { NotificationSwitch } from "./NotificationSwitch.js";
import { PhoneNotificationSwitch } from "./PhoneNotificationSwitch.js";
import { StayConnectedSwitch } from "./StayConnectedSwitch.js";

export function NotificationsPage({ mailboxes }: { mailboxes: MyMailbox[] }) {
  const { isOn, muted, staysConnected } = useNotificationSettings();
  const getsPush = usePhoneGetsPush();
  let content = (
    <p className="text-sm text-text-muted">
      This browser can't show notifications here. They need a recent browser and an https address.
    </p>
  );
  if (canNotify()) {
    content = (
      <div className="space-y-5">
        <NotificationSwitch isOn={isOn} />
        {isOn && <MailboxSwitches mailboxes={mailboxes} muted={muted} />}
      </div>
    );
  }
  if (isPhoneApp()) {
    content = (
      <div className="space-y-5">
        <PhoneNotificationSwitch isOn={isOn} />
        {isOn && !getsPush && <StayConnectedSwitch isOn={staysConnected} />}
        {isOn && <MailboxSwitches mailboxes={mailboxes} muted={muted} />}
      </div>
    );
  }
  return (
    <SettingsSection
      title="Notifications"
      description="Tells you about new mail while you're doing something else. Only on this device."
    >
      {content}
    </SettingsSection>
  );
}
