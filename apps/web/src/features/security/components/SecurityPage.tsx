import type { Passkey } from "../passkeys.api.js";
import { ChangePasswordForm } from "./ChangePasswordForm.js";
import { PasskeySettings } from "./PasskeySettings.js";
import { TwoFactorSettings } from "./TwoFactorSettings.js";

interface SecurityPageProps {
  twoFactorEnabled: boolean;
  passkeys: Passkey[];
}

export function SecurityPage({ twoFactorEnabled, passkeys }: SecurityPageProps) {
  return (
    <div className="space-y-8">
      <TwoFactorSettings enabled={twoFactorEnabled} />
      <PasskeySettings passkeys={passkeys} />
      <ChangePasswordForm />
    </div>
  );
}
