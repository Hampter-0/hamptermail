import { linkMailboxSchema } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { mailboxErrorText } from "../mailbox-errors.js";
import { linkMailbox } from "../mailboxes.api.js";

export function LinkMailboxDialog() {
  return (
    <FormDialog
      title="Link a mailbox"
      description="Use an account that already exists on your mail server. You get access to it right away."
      trigger={<Button size="sm">Link mailbox</Button>}
      submitLabel="Link mailbox"
      schema={linkMailboxSchema}
      onSave={linkMailbox}
      failureText={mailboxErrorText}
    >
      {(errors) => (
        <>
          <FormField
            label="Name"
            name="displayName"
            placeholder="Support"
            autoComplete="off"
            error={errors.displayName}
          />
          <FormField
            label="Address"
            name="address"
            type="email"
            placeholder="support@example.com"
            autoComplete="off"
            error={errors.address}
          />
          <FormField
            label="Mailbox password"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="Stored encrypted. The people you give access never see it."
            error={errors.password}
          />
        </>
      )}
    </FormDialog>
  );
}
