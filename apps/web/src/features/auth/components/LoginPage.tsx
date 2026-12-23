import { APP_NAME } from "@hamptermail/shared";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { LoginForm } from "./LoginForm.js";
import { PasskeyButton } from "./PasskeyButton.js";
import { TwoFactorForm } from "./TwoFactorForm.js";

export function LoginPage({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();
  const [needsCode, setNeedsCode] = useState(false);

  function openApp() {
    router.history.push(safeRedirectTarget(redirectTo));
  }

  if (needsCode) {
    return (
      <CenteredPage title="Two-step verification" description="Enter a code to finish signing in.">
        <TwoFactorForm
          onSignedIn={openApp}
          onRestart={() => {
            setNeedsCode(false);
          }}
        />
      </CenteredPage>
    );
  }

  return (
    <CenteredPage title={`Sign in to ${APP_NAME}`}>
      <div className="space-y-5">
        <LoginForm
          onSignedIn={openApp}
          onTwoFactor={() => {
            setNeedsCode(true);
          }}
        />
        <PasskeyButton onSignedIn={openApp} />
      </div>
    </CenteredPage>
  );
}
