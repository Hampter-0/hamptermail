import { saveSignatureSchema, type MyMailbox } from "@hamptermail/shared";
import { HtmlField } from "../../../components/editor/HtmlField.js";
import { Button } from "../../../components/ui/Button.js";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { htmlPreview } from "../../../lib/html.js";
import { saveSignature } from "../../mailboxes/mailboxes.api.js";
import { VariablesHint } from "../../templates/components/VariablesHint.js";

export function SignatureRow({ mailbox }: { mailbox: MyMailbox }) {
  const { id, address, displayName, signature } = mailbox;
  return (
    <ListRow
      title={`${displayName} (${address})`}
      description={htmlPreview(signature) || "No signature"}
      actions={
        <FormDialog
          title={`Signature of ${address}`}
          description="Everyone who sends from this mailbox gets this signature."
          trigger={
            <Button variant="ghost" size="sm" aria-label={`Edit signature of ${address}`}>
              Edit
            </Button>
          }
          submitLabel="Save"
          schema={saveSignatureSchema}
          onSave={(input) => saveSignature(id, input)}
          failureText={() => "Could not save the signature. Try again."}
        >
          {(errors) => (
            <HtmlField
              label="Signature"
              name="html"
              defaultValue={signature}
              hint={<VariablesHint />}
              error={errors.html}
            />
          )}
        </FormDialog>
      }
    />
  );
}
