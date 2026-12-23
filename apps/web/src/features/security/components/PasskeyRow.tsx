import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { removePasskey, type Passkey } from "../passkeys.api.js";

export function PasskeyRow({ passkey }: { passkey: Passkey }) {
  const name = passkey.name ?? "Passkey";

  return (
    <ListRow
      title={name}
      description={`Added ${passkey.createdAt.toLocaleDateString()}`}
      actions={
        <ConfirmDialog
          title={`Remove ${name}?`}
          description="You can't sign in with it anymore. Your device may still show it until you delete it there too."
          submitLabel="Remove passkey"
          onConfirm={() => removePasskey(passkey.id)}
          trigger={
            <Button variant="ghost" size="sm" aria-label={`Remove ${name}`}>
              Remove
            </Button>
          }
        />
      }
    />
  );
}
