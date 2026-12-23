import { inviteUserSchema } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { ApiError } from "../../../lib/api.js";
import { roleOptions } from "../role-options.js";
import { inviteUser } from "../users.api.js";
import { InviteLink } from "./InviteLink.js";

function failureText(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "There is already a user with this email.";
  }
  return "Could not invite this user. Try again.";
}

export function InviteUserDialog() {
  return (
    <FormDialog
      title="Invite a user"
      trigger={<Button size="sm">Invite user</Button>}
      submitLabel="Send invite"
      schema={inviteUserSchema}
      onSave={async (input) => ({ email: input.email, ...(await inviteUser(input)) })}
      renderSaved={({ email, url }) => <InviteLink email={email} url={url} />}
      failureText={failureText}
    >
      {(errors) => (
        <>
          <FormField label="Name" name="name" autoComplete="off" error={errors.name} />
          <FormField
            label="Email"
            name="email"
            type="email"
            autoComplete="off"
            hint="Use one they can read without Hamptermail; the invite goes there."
            error={errors.email}
          />
          <Select label="Role" name="role" options={roleOptions} defaultValue="user" />
        </>
      )}
    </FormDialog>
  );
}
