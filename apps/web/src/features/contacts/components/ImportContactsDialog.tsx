import {
  importContactsSchema,
  MAX_IMPORTED_CONTACTS,
  type ImportContactsInput,
  type MyMailbox,
} from "@hamptermail/shared";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { OwnerSelect } from "../../mailboxes/components/OwnerSelect.js";
import { readWithOwner } from "../../mailboxes/owner.js";
import { importContacts } from "../contacts.api.js";
import { foundText, importedText } from "../import-text.js";
import { readVcards, type ReadVcards } from "../vcard/read-vcards.js";

async function save(input: ImportContactsInput) {
  const { added } = await importContacts(input);
  return { added, known: input.contacts.length - added };
}

// The error of an earlier try is over once there's a file that fits.
function fileError(found: ReadVcards | undefined, error: string | undefined) {
  if (found && found.contacts.length <= MAX_IMPORTED_CONTACTS) {
    return undefined;
  }
  return error;
}

export function ImportContactsDialog({ mailboxes }: { mailboxes: MyMailbox[] }) {
  const [found, setFound] = useState<ReadVcards>();

  async function readFile(file: File | undefined) {
    setFound(undefined);
    if (file) {
      setFound(readVcards(await file.arrayBuffer()));
    }
  }

  return (
    <FormDialog
      title="Import contacts"
      description="Takes names and email addresses from a vCard file (.vcf), which other mail programs can export. Phone numbers and other details are left out, so keep the file."
      trigger={
        <Button variant="secondary" size="sm">
          Import
        </Button>
      }
      submitLabel="Import"
      schema={importContactsSchema}
      readForm={(form) => ({ ...readWithOwner(form), contacts: found?.contacts ?? [] })}
      onSave={save}
      onClose={() => {
        setFound(undefined);
      }}
      renderSaved={(saved) => <Alert tone="success">{importedText(saved)}</Alert>}
      failureText={() => "Could not import the contacts. Try again."}
    >
      {(errors) => (
        <>
          <FormField
            label="File"
            type="file"
            accept=".vcf,.vcard,text/vcard,text/x-vcard"
            hint={found && foundText(found)}
            error={fileError(found, errors.contacts)}
            className="h-auto cursor-pointer py-2 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-white/8 file:px-3 file:py-1.5 file:text-text"
            onChange={(event) => void readFile(event.target.files?.[0])}
          />
          <OwnerSelect mailboxes={mailboxes} />
        </>
      )}
    </FormDialog>
  );
}
