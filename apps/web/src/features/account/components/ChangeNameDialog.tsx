import { saveNameSchema } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { saveName } from "../account.api.js";

export function ChangeNameDialog({ name }: { name: string }) {
  return (
    <FormDialog
      title="Change your name"
      trigger={
        <Button variant="ghost" size="sm" aria-label="Change your name">
          Change
        </Button>
      }
      submitLabel="Save"
      schema={saveNameSchema}
      onSave={(input) => saveName(input.name)}
      failureText={() => "Could not save your name. Try again."}
    >
      {(errors) => (
        <FormField
          label="Name"
          name="name"
          defaultValue={name}
          autoComplete="name"
          error={errors.name}
        />
      )}
    </FormDialog>
  );
}
