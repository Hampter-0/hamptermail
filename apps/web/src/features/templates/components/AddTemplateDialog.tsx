import { addTemplateSchema, type MyMailbox } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { OwnerSelect } from "../../mailboxes/components/OwnerSelect.js";
import { readWithOwner } from "../../mailboxes/owner.js";
import { addTemplate } from "../templates.api.js";
import { TemplateFields } from "./TemplateFields.js";

export function AddTemplateDialog({ mailboxes }: { mailboxes: MyMailbox[] }) {
  return (
    <FormDialog
      title="Add template"
      trigger={<Button size="sm">Add template</Button>}
      submitLabel="Save"
      schema={addTemplateSchema}
      readForm={readWithOwner}
      onSave={addTemplate}
      failureText={() => "Could not save the template. Try again."}
    >
      {(errors) => (
        <>
          <TemplateFields start={{ name: "", html: "" }} errors={errors} />
          <OwnerSelect mailboxes={mailboxes} />
        </>
      )}
    </FormDialog>
  );
}
