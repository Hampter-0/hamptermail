import type { Passkey } from "../passkeys.api.js";
import { ChangePasswordForm } from "./ChangePasswordForm.js";
import { PasskeySettings } from "./PasskeySettings.js";
import { TwoFactorSettings, type TwoFactorSettingsProps } from "./TwoFactorSettings.js";

interface SecurityPageProps extends TwoFactorSettingsProps {
  passkeys: Passkey[];
}

export function SecurityPage({ passkeys, ...twoFactor }: SecurityPageProps) {
  return (
    <div className="space-y-8">
      <TwoFactorSettings {...twoFactor} />
      <PasskeySettings passkeys={passkeys} />
      <ChangePasswordForm />
    </div>
  );
}
