import type { Contact, MyMailbox } from "@hamptermail/shared";
import { z } from "zod";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { Select } from "../../../components/ui/Select.js";
import { downloadFile } from "../../../lib/download.js";
import { ownerName } from "../../mailboxes/owner.js";
import { writeVcards } from "../vcard/write-vcards.js";

const exportSchema = z.object({ book: z.string() });

// "" stands for all of them.
function bookOf({ mailboxId }: Contact) {
  return mailboxId ?? "own";
}

export function ExportContactsDialog({
  contacts,
  mailboxes,
}: {
  contacts: Contact[];
  mailboxes: MyMailbox[];
}) {
  const books = new Map(
    contacts.map((contact) => [bookOf(contact), ownerName(contact.mailboxId, mailboxes)]),
  );

  function save({ book }: z.infer<typeof exportSchema>) {
    const chosen = contacts.filter((contact) => !book || bookOf(contact) === book);
    downloadFile("contacts.vcf", "text/vcard;charset=utf-8", writeVcards(chosen));
    return Promise.resolve();
  }

  return (
    <FormDialog
      title="Export contacts"
      description="Saves a vCard file (.vcf) that other mail programs can import."
      trigger={
        <Button variant="secondary" size="sm">
          Export
        </Button>
      }
      submitLabel="Download"
      schema={exportSchema}
      onSave={save}
      failureText={() => "Could not make the file. Try again."}
    >
      {() => (
        <Select
          label="Which contacts"
          name="book"
          options={[
            { value: "", label: "All contacts" },
            ...[...books].map(([value, label]) => ({ value, label })),
          ]}
        />
      )}
    </FormDialog>
  );
}
