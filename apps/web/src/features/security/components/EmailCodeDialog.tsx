import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { codeValue } from "../../../lib/form.js";
import { sendEmailCode, verifyTwoFactor } from "../../auth/two-factor.api.js";

interface EmailCodeDialogProps {
  email: string;
  // True when they read this address in Hamptermail itself.
  isOwnMailbox: boolean;
  trigger: ReactNode;
}

function errorFor(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return "That code isn't right.";
  }
  return "Could not check the code. Send a new one and try again.";
}

// Only turns on after a code came in, so nobody locks themselves out.
export function EmailCodeDialog({ email, isOwnMailbox, trigger }: EmailCodeDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  function changeOpen(next: boolean) {
    setOpen(next);
    setSent(false);
    setError(undefined);
  }

  async function send() {
    setError(undefined);
    setPending(true);
    try {
      await sendEmailCode();
      setSent(true);
    } catch {
      setError("Could not send a code. Try again.");
    }
    setPending(false);
  }

  async function turnOn(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = codeValue(event.currentTarget, "code");
    setError(undefined);
    setPending(true);
    try {
      await verifyTwoFactor("email", code, false);
      changeOpen(false);
      await router.invalidate();
    } catch (caught) {
      setError(errorFor(caught));
    }
    setPending(false);
  }

  let step = (
    <div className="space-y-4">
      <p className="text-sm text-text-muted">
        We send a code to {email} each time you sign in. Check first that it reaches you.
      </p>
      {isOwnMailbox && (
        <Alert>
          You read this address in Hamptermail, so you may need the code to get to the code. Use
          another address or an authenticator app.
        </Alert>
      )}
      {error && <Alert>{error}</Alert>}
      <Button disabled={pending} onClick={() => void send()}>
        Send code
      </Button>
    </div>
  );
  if (sent) {
    step = (
      <form className="space-y-4" onSubmit={(event) => void turnOn(event)} noValidate>
        <FormField
          label="Code from the email"
          name="code"
          autoComplete="one-time-code"
          inputMode="numeric"
          autoFocus
          hint={`Sent to ${email}. It can take a minute.`}
          error={error}
        />
        <div className="flex gap-2">
          <Button type="submit" disabled={pending}>
            Turn on
          </Button>
          <Button variant="ghost" disabled={pending} onClick={() => void send()}>
            Send again
          </Button>
        </div>
      </form>
    );
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen} title="Get codes by email" trigger={trigger}>
      {step}
    </Dialog>
  );
}
