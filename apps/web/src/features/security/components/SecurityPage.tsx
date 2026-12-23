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
    <main className="mx-auto max-w-2xl space-y-8 p-6">
      <h1 className="text-2xl font-semibold">Security</h1>
      <TwoFactorSettings enabled={twoFactorEnabled} />
      <PasskeySettings passkeys={passkeys} />
      <ChangePasswordForm />
    </main>
  );
}
