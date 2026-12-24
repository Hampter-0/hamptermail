import { APP_NAME } from "@hamptermail/shared";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { isPhoneApp } from "../../../lib/phone.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { ChangeServerButton } from "./ChangeServerButton.js";
import { LoginForm } from "./LoginForm.js";
import { PasskeyButton } from "./PasskeyButton.js";
import { TwoFactorForm } from "./TwoFactorForm.js";

export function LoginPage({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [codeMethod, setCodeMethod] = useState<"totp" | "email">();

  function openApp() {
    router.history.push(safeRedirectTarget(redirectTo));
  }

  if (codeMethod) {
    return (
      <CenteredPage title="Two-step verification" description="Enter a code to finish signing in.">
        <TwoFactorForm
          firstMethod={codeMethod}
          onSignedIn={openApp}
          onRestart={() => {
            setCodeMethod(undefined);
          }}
        />
      </CenteredPage>
    );
  }

  return (
    <CenteredPage title={`Sign in to ${APP_NAME}`}>
      <div className="space-y-5">
        <LoginForm onSignedIn={openApp} onTwoFactor={setCodeMethod} />
        <PasskeyButton onSignedIn={openApp} />
        {isPhoneApp() && <ChangeServerButton />}
      </div>
    </CenteredPage>
  );
}
