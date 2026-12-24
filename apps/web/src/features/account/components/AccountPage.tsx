import type { SessionUser } from "@hamptermail/shared";
import { ButtonLink } from "../../../components/ui/ButtonLink.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { AccountRow } from "./AccountRow.js";
import { ChangeEmailDialog } from "./ChangeEmailDialog.js";
import { ChangeNameDialog } from "./ChangeNameDialog.js";
import { PictureSettings } from "./PictureSettings.js";

function roleText({ role }: SessionUser) {
  if (role === "admin") {
    return "Admin";
  }
  return "User";
}

export function AccountPage({ user }: { user: SessionUser }) {
  return (
    <div className="space-y-8">
      <PictureSettings user={user} />
      <SettingsSection title="About you" description="How you sign in, and what others see.">
        <div className="divide-y divide-border">
          <AccountRow
            label="Name"
            value={user.name}
            action={<ChangeNameDialog name={user.name} />}
          />
          <AccountRow label="Email" value={user.email} action={<ChangeEmailDialog />} />
          <AccountRow
            label="Password and two-step verification"
            value="Under Security"
            action={
              <ButtonLink to="/settings/security" variant="ghost" size="sm">
                Open
              </ButtonLink>
            }
          />
          <AccountRow label="Role" value={roleText(user)} action={null} />
        </div>
      </SettingsSection>
    </div>
  );
}
