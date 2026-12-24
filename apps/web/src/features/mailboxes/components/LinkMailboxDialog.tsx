import { linkMailboxSchema } from "@hamptermail/shared";
import type { ReactNode } from "react";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { mailboxErrorText } from "../mailbox-errors.js";
import { linkMailbox } from "../mailboxes.api.js";

interface LinkMailboxDialogProps {
  trigger: ReactNode;
  address?: string;
}

export function LinkMailboxDialog({ trigger, address }: LinkMailboxDialogProps) {
  return (
    <FormDialog
      title="Link a mailbox"
      description="Use an account that already exists on your mail server. You get access to it right away."
      trigger={trigger}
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
            defaultValue={address}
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
