import { useRouter } from "@tanstack/react-router";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { formValues } from "../../../lib/form.js";
import { addPasskey } from "../passkeys.api.js";

function errorText(error: unknown) {
  if (error instanceof ApiError && error.code === "SESSION_NOT_FRESH") {
    return "You signed in a while ago. Sign out and in again, then add the passkey.";
  }
  if (error instanceof Error && error.name === "InvalidStateError") {
    return "This device already has a passkey for your account.";
  }
  return "The passkey was not added. Try again.";
}

export function AddPasskeyForm() {
  const router = useRouter();
  const [nameError, setNameError] = useState<string>();
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { name } = formValues(form);
    if (typeof name !== "string" || !name.trim()) {
      setNameError("Give it a name, so you can tell your passkeys apart.");
      return;
    }

    setNameError(undefined);
    setFailure(undefined);
    setPending(true);
    try {
      await addPasskey(name.trim());
      form.reset();
      await router.invalidate();
    } catch (caught) {
      setFailure(errorText(caught));
    }
    setPending(false);
  }

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
      <FormField
        label="Passkey name"
        name="name"
        placeholder="Work laptop"
        maxLength={60}
        autoComplete="off"
        error={nameError}
      />
      {failure && <Alert>{failure}</Alert>}
      <Button type="submit" variant="secondary" disabled={pending}>
        Add passkey
      </Button>
    </form>
  );
}
