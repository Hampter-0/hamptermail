import { APP_NAME } from "@hamptermail/shared";
import { useRouter } from "@tanstack/react-router";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { safeRedirectTarget } from "../redirect-target.js";
import { LoginForm } from "./LoginForm.js";

export function LoginPage({ redirectTo }: { redirectTo?: string }) {
  const router = useRouter();

  return (
    <CenteredPage title={`Sign in to ${APP_NAME}`}>
      <LoginForm
        onSignedIn={() => {
          router.history.push(safeRedirectTarget(redirectTo));
        }}
      />
    </CenteredPage>
  );
}
