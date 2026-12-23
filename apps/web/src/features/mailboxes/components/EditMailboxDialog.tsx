import { updateMailboxSchema, type Mailbox } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { mailboxErrorText } from "../mailbox-errors.js";
import { updateMailbox } from "../mailboxes.api.js";

export function EditMailboxDialog({ mailbox }: { mailbox: Mailbox }) {
  return (
    <FormDialog
      title={`Edit ${mailbox.address}`}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Edit ${mailbox.displayName}`}>
          Edit
        </Button>
      }
      submitLabel="Save"
      schema={updateMailboxSchema}
      onSave={(input) => updateMailbox(mailbox.id, input)}
      failureText={mailboxErrorText}
    >
      {(errors) => (
        <>
          <FormField
            label="Name"
            name="displayName"
            defaultValue={mailbox.displayName}
            autoComplete="off"
            error={errors.displayName}
          />
          <FormField
            label="Mailbox password"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="Only fill this in when it changed on the mail server."
            error={errors.password}
          />
        </>
      )}
    </FormDialog>
  );
}
