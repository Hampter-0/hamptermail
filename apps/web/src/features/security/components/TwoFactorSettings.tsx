import type { Account } from "@hamptermail/shared";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { TwoFactorOff } from "./TwoFactorOff.js";
import { TwoFactorOn } from "./TwoFactorOn.js";

export interface TwoFactorSettingsProps {
  account: Account;
  email: string;
  isOwnMailbox: boolean;
}

export function TwoFactorSettings({ account, email, isOwnMailbox }: TwoFactorSettingsProps) {
  let content = (
    <TwoFactorOff email={email} canEmail={account.canEmail} isOwnMailbox={isOwnMailbox} />
  );
  if (account.twoFactorMethod) {
    content = <TwoFactorOn method={account.twoFactorMethod} email={email} />;
  }

  return (
    <SettingsSection
      title="Two-step verification"
      description="After your password, also ask for a code from your phone or your email."
    >
      {content}
    </SettingsSection>
  );
}
