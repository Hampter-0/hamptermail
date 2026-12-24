import { addTemplateSchema, type MyMailbox } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { Select } from "../../../components/ui/Select.js";
import { formValues } from "../../../lib/form.js";
import { addTemplate } from "../templates.api.js";
import { TemplateFields } from "./TemplateFields.js";

function readTemplate(form: HTMLFormElement) {
  const values = formValues(form);
  if (!values.mailboxId) {
    return { ...values, mailboxId: null };
  }
  return values;
}

// Mailboxes are the ones you may add shared templates to.
export function AddTemplateDialog({ mailboxes }: { mailboxes: MyMailbox[] }) {
  const owners = mailboxes.map(({ id, displayName }) => ({
    value: id,
    label: `Everyone in ${displayName}`,
  }));
  return (
    <FormDialog
      title="Add template"
      trigger={<Button size="sm">Add template</Button>}
      submitLabel="Save"
      schema={addTemplateSchema}
      readForm={readTemplate}
      onSave={addTemplate}
      failureText={() => "Could not save the template. Try again."}
    >
      {(errors) => (
        <>
          <TemplateFields start={{ name: "", html: "" }} errors={errors} />
          {owners.length > 0 && (
            <Select
              label="Who can use it"
              name="mailboxId"
              options={[{ value: "", label: "Only me, in all my mailboxes" }, ...owners]}
            />
          )}
        </>
      )}
    </FormDialog>
  );
}
