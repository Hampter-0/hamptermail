import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Checkbox } from "../../../components/ui/Checkbox.js";
import { FormField } from "../../../components/ui/FormField.js";
import { codeValue } from "../../../lib/form.js";
import { twoFactorFailure, type TwoFactorFailure } from "../two-factor-error.js";
import { sendEmailCode, verifyTwoFactor, type TwoFactorMethod } from "../two-factor.api.js";

interface TwoFactorFormProps {
  firstMethod: "totp" | "email";
  onSignedIn: () => void;
  onRestart: () => void;
}

const methods = {
  totp: {
    field: {
      label: "Code from your authenticator app",
      hint: "Open the app and enter the 6 digits.",
      inputMode: "numeric",
    },
    other: "backup",
    otherLabel: "Use a backup code",
  },
  email: {
    field: {
      label: "Code from your email",
      hint: "It can take a minute. Also look in your spam folder.",
      inputMode: "numeric",
    },
    other: undefined,
    otherLabel: "Send a new code",
  },
  backup: {
    field: { label: "Backup code", hint: "Each backup code works once.", inputMode: "text" },
    other: "totp",
    otherLabel: "Use your authenticator app",
  },
} as const;

const alerts: Partial<Record<TwoFactorFailure, string>> = {
  expired: "This sign-in has expired. Go back and sign in again.",
  locked: "Too many wrong codes. Wait a few minutes and try again.",
  unknown: "Could not check the code. Try again.",
};

function fieldError(failure: TwoFactorFailure | undefined) {
  if (failure === "wrong") {
    return "That code isn't right.";
  }
  return undefined;
}

export function TwoFactorForm({ firstMethod, onSignedIn, onRestart }: TwoFactorFormProps) {
  const [method, setMethod] = useState<TwoFactorMethod>(firstMethod);
  const [failure, setFailure] = useState<TwoFactorFailure>();
  const [pending, setPending] = useState(false);
  const { field, other, otherLabel } = methods[method];
  const alert = failure && alerts[failure];

  async function sendCode() {
    try {
      await sendEmailCode();
    } catch (error) {
      setFailure(twoFactorFailure(error));
    }
  }

  function tryOther() {
    setFailure(undefined);
    if (other) {
      setMethod(other);
      return;
    }
    void sendCode();
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = codeValue(event.currentTarget, "code");
    const trustDevice = new FormData(event.currentTarget).get("trustDevice") === "on";
    setFailure(undefined);
    setPending(true);
    try {
      await verifyTwoFactor(method, code, trustDevice);
      onSignedIn();
    } catch (error) {
      setFailure(twoFactorFailure(error));
      setPending(false);
    }
  }

  // Keyed by method, so the code field starts empty after switching.
  return (
    <form
      key={method}
      className="space-y-5"
      onSubmit={(event) => void handleSubmit(event)}
      noValidate
    >
      <FormField
        name="code"
        autoComplete="one-time-code"
        autoFocus
        {...field}
        error={fieldError(failure)}
      />
      <Checkbox name="trustDevice" label="Trust this device for 30 days" />
      {alert && <Alert>{alert}</Alert>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        Verify
      </Button>
      <div className="flex justify-between">
        <Button variant="ghost" size="sm" onClick={tryOther}>
          {otherLabel}
        </Button>
        <Button variant="ghost" size="sm" onClick={onRestart}>
          Back to sign in
        </Button>
      </div>
    </form>
  );
}
