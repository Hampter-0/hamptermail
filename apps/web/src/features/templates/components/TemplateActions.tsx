import { updateTemplateSchema, type Template } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { removeTemplate, updateTemplate } from "../templates.api.js";
import { TemplateFields } from "./TemplateFields.js";

export function TemplateActions({ template }: { template: Template }) {
  const { id, name } = template;
  return (
    <>
      <FormDialog
        title={`Edit ${name}`}
        trigger={
          <Button variant="ghost" size="sm" aria-label={`Edit ${name}`}>
            Edit
          </Button>
        }
        submitLabel="Save"
        schema={updateTemplateSchema}
        onSave={(input) => updateTemplate(id, input)}
        failureText={() => "Could not save the template. Try again."}
      >
        {(errors) => <TemplateFields start={template} errors={errors} />}
      </FormDialog>
      <ConfirmDialog
        title={`Remove ${name}?`}
        description="Messages you already wrote with it stay the same."
        submitLabel="Remove template"
        onConfirm={() => removeTemplate(id)}
        trigger={
          <Button variant="ghost" size="sm" aria-label={`Remove ${name}`}>
            Remove
          </Button>
        }
      />
    </>
  );
}
