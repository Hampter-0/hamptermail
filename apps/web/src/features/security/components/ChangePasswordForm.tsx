import { changePasswordSchema } from "@hamptermail/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormField } from "../../../components/ui/FormField.js";
import { ApiError } from "../../../lib/api.js";
import { fieldErrors, formValues, type FieldErrors } from "../../../lib/form.js";
import { changePassword } from "../password.api.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";

type Status = "idle" | "pending" | "done" | "failed";

export function ChangePasswordForm() {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const parsed = changePasswordSchema.safeParse(formValues(form));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setStatus("pending");
    try {
      await changePassword(parsed.data.currentPassword, parsed.data.password);
      form.reset();
      setStatus("done");
    } catch (caught) {
      if (caught instanceof ApiError && caught.code === "INVALID_PASSWORD") {
        setErrors({ currentPassword: "That's not your current password" });
        setStatus("idle");
        return;
      }
      setStatus("failed");
    }
  }

  return (
    <SettingsSection title="Password" description="Changing it signs you out everywhere else.">
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <FormField
          label="Current password"
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword}
        />
        <FormField
          label="New password"
          name="password"
          type="password"
          autoComplete="new-password"
          hint="At least 10 characters."
          error={errors.password}
        />
        <FormField
          label="Confirm new password"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword}
        />
        {status === "failed" && <Alert>Could not change your password. Try again.</Alert>}
        {status === "done" && <Alert tone="success">Password changed.</Alert>}
        <Button type="submit" variant="secondary" disabled={status === "pending"}>
          Change password
        </Button>
      </form>
    </SettingsSection>
  );
}
