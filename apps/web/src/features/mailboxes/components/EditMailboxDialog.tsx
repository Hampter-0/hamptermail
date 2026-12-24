import {
  accountPasswordSchema,
  updateMailboxSchema,
  type Mailbox,
  type UpdateMailboxInput,
} from "@hamptermail/shared";
import { z } from "zod";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { mailboxErrorText } from "../mailbox-errors.js";
import { updateMailbox } from "../mailboxes.api.js";
import { changeServerPassword } from "../server-accounts.api.js";

const managedMailboxSchema = updateMailboxSchema.extend({
  password: z.union([z.literal(""), accountPasswordSchema], "Use 10 to 72 characters"),
});

async function saveManagedMailbox(id: string, { displayName, password }: UpdateMailboxInput) {
  await updateMailbox(id, { displayName, password: "" });
  if (password) {
    await changeServerPassword(id, password);
  }
}

interface EditMailboxDialogProps {
  mailbox: Mailbox;
  // Whether Hamptermail can change the password on the mail server itself.
  managed: boolean;
}

export function EditMailboxDialog({ mailbox, managed }: EditMailboxDialogProps) {
  let schema: z.ZodType<UpdateMailboxInput> = updateMailboxSchema;
  let save = updateMailbox;
  let passwordLabel = "Mailbox password";
  let passwordHint = "Only fill this in when it changed on the mail server.";
  if (managed) {
    schema = managedMailboxSchema;
    save = saveManagedMailbox;
    passwordLabel = "New mailbox password";
    passwordHint =
      "Leave empty to keep it. A new one also counts for mail apps, and takes a few seconds.";
  }

  return (
    <FormDialog
      title={`Edit ${mailbox.address}`}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Edit ${mailbox.displayName}`}>
          Edit
        </Button>
      }
      submitLabel="Save"
      schema={schema}
      onSave={(input) => save(mailbox.id, input)}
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
            label={passwordLabel}
            name="password"
            type="password"
            autoComplete="new-password"
            hint={passwordHint}
            error={errors.password}
          />
        </>
      )}
    </FormDialog>
  );
}
