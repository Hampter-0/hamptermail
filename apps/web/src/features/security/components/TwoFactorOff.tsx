import { Button } from "../../../components/ui/Button.js";
import { AuthenticatorDialog } from "./AuthenticatorDialog.js";
import { EmailCodeDialog } from "./EmailCodeDialog.js";

interface TwoFactorOffProps {
  email: string;
  canEmail: boolean;
  isOwnMailbox: boolean;
}

export function TwoFactorOff({ email, canEmail, isOwnMailbox }: TwoFactorOffProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <AuthenticatorDialog trigger={<Button>Set up authenticator app</Button>} />
        {canEmail && (
          <EmailCodeDialog
            email={email}
            isOwnMailbox={isOwnMailbox}
            trigger={<Button variant="secondary">Get codes by email</Button>}
          />
        )}
      </div>
      <p className="text-xs text-text-muted">
        An app is the safest.
        {!canEmail &&
          " Codes by email are possible once this server can send email: an admin sets SMTP_HOST."}
      </p>
    </div>
  );
}
