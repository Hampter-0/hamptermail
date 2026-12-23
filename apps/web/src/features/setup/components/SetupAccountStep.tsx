import { setupSchema } from "@hamptermail/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { completeSetup } from "../setup.api.js";

interface SetupAccountStepProps {
  code: string;
  onComplete: () => void;
}

export function SetupAccountStep({ code, onComplete }: SetupAccountStepProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = setupSchema.safeParse({ ...formValues(event.currentTarget), code });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailed(false);
    setPending(true);
    try {
      await completeSetup(parsed.data);
      onComplete();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField label="Your name" name="name" autoComplete="name" autoFocus error={errors.name} />
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        hint="Use one outside this mail server, so a password reset still reaches you."
        error={errors.email}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="At least 10 characters."
        error={errors.password}
      />
      {failed && <Alert>Could not finish setup. Try again.</Alert>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        Create account
      </Button>
    </form>
  );
}
