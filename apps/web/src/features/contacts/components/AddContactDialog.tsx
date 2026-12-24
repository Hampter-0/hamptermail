import { addContactSchema, type MyMailbox } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { OwnerSelect } from "../../mailboxes/components/OwnerSelect.js";
import { readWithOwner } from "../../mailboxes/owner.js";
import { addContact, contactErrorText } from "../contacts.api.js";
import { ContactFields } from "./ContactFields.js";

export function AddContactDialog({ mailboxes }: { mailboxes: MyMailbox[] }) {
  return (
    <FormDialog
      title="Add contact"
      trigger={<Button size="sm">Add contact</Button>}
      submitLabel="Save"
      schema={addContactSchema}
      readForm={readWithOwner}
      onSave={addContact}
      failureText={contactErrorText}
    >
      {(errors) => (
        <>
          <ContactFields errors={errors} />
          <OwnerSelect mailboxes={mailboxes} />
        </>
      )}
    </FormDialog>
  );
}
