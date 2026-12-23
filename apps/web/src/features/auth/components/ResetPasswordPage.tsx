import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { CenteredPage } from "../../../components/ui/CenteredPage.js";
import { ResetPasswordForm } from "./ResetPasswordForm.js";

interface ResetPasswordPageProps {
  token?: string;
}

type Status = "form" | "done" | "invalid";

const linkClass = "block text-center text-sm text-accent-soft hover:text-accent-pale";

export function ResetPasswordPage({ token }: ResetPasswordPageProps) {
  const [status, setStatus] = useState<Status>("form");

  if (status === "done") {
    return (
      <CenteredPage title="Password changed">
        <div className="space-y-5">
          <p className="text-sm text-text-muted">
            Your password was changed and you were signed out everywhere. Sign in with your new
            password.
          </p>
          <Link to="/login" className={linkClass}>
            Go to sign in
          </Link>
        </div>
      </CenteredPage>
    );
  }

  if (!token || status === "invalid") {
    return (
      <CenteredPage title="Link expired">
        <div className="space-y-5">
          <p className="text-sm text-text-muted">
            This reset link is invalid or has expired. Request a new one to continue.
          </p>
          <Link to="/forgot-password" className={linkClass}>
            Request a new link
          </Link>
        </div>
      </CenteredPage>
    );
  }

  return (
    <CenteredPage title="Choose a new password">
      <ResetPasswordForm
        token={token}
        onDone={() => {
          setStatus("done");
        }}
        onInvalidToken={() => {
          setStatus("invalid");
        }}
      />
    </CenteredPage>
  );
}
