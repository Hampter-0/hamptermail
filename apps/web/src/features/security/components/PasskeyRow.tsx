import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { removePasskey, type Passkey } from "../passkeys.api.js";

export function PasskeyRow({ passkey }: { passkey: Passkey }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const name = passkey.name ?? "Passkey";

  async function handleRemove() {
    setFailed(false);
    try {
      await removePasskey(passkey.id);
      setOpen(false);
      await router.invalidate();
    } catch {
      setFailed(true);
    }
  }

  return (
    <li className="flex items-center gap-3 py-3 first:pt-0">
      <div className="mr-auto min-w-0">
        <p className="truncate text-sm">{name}</p>
        <p className="text-xs text-text-muted">Added {passkey.createdAt.toLocaleDateString()}</p>
      </div>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={`Remove ${name}?`}
        description="You can't sign in with it anymore. Your device may still show it until you delete it there too."
        trigger={
          <Button variant="ghost" size="sm" aria-label={`Remove ${name}`}>
            Remove
          </Button>
        }
        footer={
          <Button variant="danger" onClick={() => void handleRemove()}>
            Remove passkey
          </Button>
        }
      >
        {failed && <Alert>Could not remove it. Try again.</Alert>}
      </Dialog>
    </li>
  );
}
