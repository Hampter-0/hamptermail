import type { Account } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { turnOffTwoFactor } from "../two-factor.api.js";
import { ConfirmWithPasswordDialog } from "./ConfirmWithPasswordDialog.js";
import { NewBackupCodesDialog } from "./NewBackupCodesDialog.js";

interface TwoFactorOnProps {
  method: Account["twoFactorMethod"];
  email: string;
}

export function TwoFactorOn({ method, email }: TwoFactorOnProps) {
  let text = "On, with an authenticator app";
  if (method === "email") {
    text = `On, with codes sent to ${email}`;
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p className="mr-auto text-sm text-success">{text}</p>
      {method === "app" && <NewBackupCodesDialog />}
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
