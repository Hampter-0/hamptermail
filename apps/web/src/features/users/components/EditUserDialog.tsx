import { updateUserSchema, type ManagedUser } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { Select } from "../../../components/ui/Select.js";
import { roleOptions } from "../role-options.js";
import { updateUser } from "../users.api.js";

export function EditUserDialog({ user, isYou }: { user: ManagedUser; isYou: boolean }) {
  let role = <Select label="Role" name="role" options={roleOptions} defaultValue={user.role} />;
  if (isYou) {
    role = (
      <>
        <input type="hidden" name="role" value={user.role} />
        <p className="text-sm text-text-muted">
          You're an admin. Only another admin can change that.
        </p>
      </>
    );
  }

  return (
    <FormDialog
      title={`Edit ${user.name}`}
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Edit ${user.name}`}>
          Edit
        </Button>
      }
      submitLabel="Save"
      schema={updateUserSchema}
      onSave={(input) => updateUser(user.id, input)}
      failureText={() => "Could not save this user. Try again."}
    >
      {(errors) => (
        <>
          <FormField
            label="Name"
            name="name"
            defaultValue={user.name}
            autoComplete="off"
            error={errors.name}
          />
          {role}
        </>
      )}
    </FormDialog>
  );
}
