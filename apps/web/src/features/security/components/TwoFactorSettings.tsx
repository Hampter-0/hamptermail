import { Button } from "../../../components/ui/Button.js";
import { turnOffTwoFactor } from "../two-factor.api.js";
import { AuthenticatorDialog } from "./AuthenticatorDialog.js";
import { ConfirmWithPasswordDialog } from "./ConfirmWithPasswordDialog.js";
import { NewBackupCodesDialog } from "./NewBackupCodesDialog.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";

function TurnedOn() {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-auto text-sm text-success">On, with an authenticator app</p>
      <NewBackupCodesDialog />
      <ConfirmWithPasswordDialog
        title="Turn off two-step verification?"
        description="Signing in will only need your password. We'll email you that it was turned off."
        trigger={<Button variant="ghost">Turn off</Button>}
        submitLabel="Turn off"
        variant="danger"
        onConfirm={turnOffTwoFactor}
      />
    </div>
  );
}

export function TwoFactorSettings({ enabled }: { enabled: boolean }) {
  let content = <AuthenticatorDialog trigger={<Button>Set up authenticator app</Button>} />;
  if (enabled) {
    content = <TurnedOn />;
  }

  return (
    <SettingsSection
      title="Two-step verification"
      description="After your password, also ask for a code from an app on your phone."
    >
      {content}
    </SettingsSection>
  );
}
