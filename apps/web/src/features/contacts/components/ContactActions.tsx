import { updateContactSchema, type Contact } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { contactErrorText, removeContact, updateContact } from "../contacts.api.js";
import { ContactFields } from "./ContactFields.js";

export function ContactActions({ contact }: { contact: Contact }) {
  const { id, name, address } = contact;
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
        schema={updateContactSchema}
        onSave={(input) => updateContact(id, input)}
        failureText={contactErrorText}
      >
        {(errors) => <ContactFields start={contact} errors={errors} />}
      </FormDialog>
      <ConfirmDialog
        title={`Remove ${name}?`}
        description={`${address} is no longer in your contacts. Mail stays where it is.`}
        submitLabel="Remove contact"
        onConfirm={() => removeContact(id)}
        trigger={
          <Button variant="ghost" size="sm" aria-label={`Remove ${name}`}>
            Remove
          </Button>
        }
      />
    </>
  );
}
