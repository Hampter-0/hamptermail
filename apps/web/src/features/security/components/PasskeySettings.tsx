import { passkeysSupported } from "../../auth/passkey.api.js";
import type { Passkey } from "../passkeys.api.js";
import { AddPasskeyForm } from "./AddPasskeyForm.js";
import { PasskeyRow } from "./PasskeyRow.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";

export function PasskeySettings({ passkeys }: { passkeys: Passkey[] }) {
  let form = <AddPasskeyForm />;
  if (!passkeysSupported()) {
    form = (
      <p className="text-sm text-text-muted">
        This browser can't add passkeys here. They need a recent browser and an https address.
      </p>
    );
  }

  return (
    <SettingsSection
      title="Passkeys"
      description="Sign in with your fingerprint, face or device PIN instead of your password and a code."
    >
      <div className="space-y-4">
        {passkeys.length > 0 && (
          <ul aria-label="Passkeys" className="divide-y divide-border">
            {passkeys.map((passkey) => (
              <PasskeyRow key={passkey.id} passkey={passkey} />
            ))}
          </ul>
        )}
        {form}
      </div>
    </SettingsSection>
  );
}
