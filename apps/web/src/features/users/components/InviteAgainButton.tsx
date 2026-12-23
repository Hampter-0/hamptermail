import type { ManagedUser } from "@hamptermail/shared";
import { useState, type ReactNode } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { Dialog } from "../../../components/ui/Dialog.js";
import { inviteAgain } from "../users.api.js";
import { InviteLink } from "./InviteLink.js";

export function InviteAgainButton({ user }: { user: ManagedUser }) {
  const [result, setResult] = useState<ReactNode>();

  async function handleClick() {
    try {
      const { url } = await inviteAgain(user.id);
      setResult(<InviteLink email={user.email} url={url} />);
    } catch {
      setResult(<Alert>Could not make a new invite. Try again.</Alert>);
    }
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Invite ${user.name} again`}
        onClick={() => void handleClick()}
      >
        Invite again
      </Button>
      <Dialog
        open={result !== undefined}
        onOpenChange={() => {
          setResult(undefined);
        }}
        title={`Invite for ${user.name}`}
      >
        {result}
      </Dialog>
    </>
  );
}
