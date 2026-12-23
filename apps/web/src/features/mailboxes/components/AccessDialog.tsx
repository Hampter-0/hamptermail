import { saveMailboxAccessSchema, type Mailbox, type ManagedUser } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { readAccess } from "../mailbox-rights.js";
import { saveMailboxAccess } from "../mailboxes.api.js";
import { UserAccessFields } from "./UserAccessFields.js";

export function AccessDialog({ mailbox, users }: { mailbox: Mailbox; users: ManagedUser[] }) {
  return (
    <FormDialog
      title={`Access to ${mailbox.displayName}`}
      description="Everyone you switch on can read this mailbox. Choose what else they can do."
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Access to ${mailbox.displayName}`}>
          Access
        </Button>
      }
      submitLabel="Save"
      schema={saveMailboxAccessSchema}
      readForm={readAccess}
      onSave={({ access }) => saveMailboxAccess(mailbox.id, access)}
      failureText={() => "Could not save who has access. Try again."}
    >
      {() => (
        <div className="divide-y divide-border">
          {users.map((user) => (
            <UserAccessFields
              key={user.id}
              user={user}
              rights={mailbox.access.find((entry) => entry.userId === user.id)}
            />
          ))}
        </div>
      )}
    </FormDialog>
  );
}
