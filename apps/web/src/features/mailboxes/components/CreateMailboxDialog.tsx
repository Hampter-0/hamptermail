import { createAccountSchema } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { mailboxErrorText } from "../mailbox-errors.js";
import { createServerAccount } from "../server-accounts.api.js";

export function CreateMailboxDialog() {
  return (
    <FormDialog
      title="New mailbox"
      description="Creates the account on your mail server and links it. This takes a few seconds."
      trigger={<Button size="sm">New mailbox</Button>}
      submitLabel="Create mailbox"
      schema={createAccountSchema}
      onSave={createServerAccount}
      failureText={mailboxErrorText}
    >
      {(errors) => (
        <>
          <FormField
            label="Name"
            name="displayName"
            placeholder="Info"
            autoComplete="off"
            error={errors.displayName}
          />
          <FormField
            label="Address"
            name="address"
            type="email"
            placeholder="info@example.com"
            autoComplete="off"
            error={errors.address}
          />
          <FormField
            label="Mailbox password"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="At least 10 characters. Mail apps on a phone or computer need it too."
            error={errors.password}
          />
        </>
      )}
    </FormDialog>
  );
}
