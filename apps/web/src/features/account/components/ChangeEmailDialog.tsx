import { changeEmailSchema } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { changeEmail } from "../account.api.js";
import { emailErrorText } from "../email-error.js";

export function ChangeEmailDialog() {
  return (
    <FormDialog
      title="Change your email address"
      description="You sign in with the new address from then on. We tell the old one that it changed."
      trigger={
        <Button variant="ghost" size="sm" aria-label="Change your email address">
          Change
        </Button>
      }
      submitLabel="Change address"
      schema={changeEmailSchema}
      onSave={changeEmail}
      failureText={emailErrorText}
    >
      {(errors) => (
        <>
          <FormField
            label="New email address"
            name="email"
            type="email"
            autoComplete="email"
            hint="Best one outside this mail server, so a reset link always reaches you."
            error={errors.email}
          />
          <FormField
            label="Your password"
            name="password"
            type="password"
            autoComplete="current-password"
            error={errors.password}
          />
        </>
      )}
    </FormDialog>
  );
}
