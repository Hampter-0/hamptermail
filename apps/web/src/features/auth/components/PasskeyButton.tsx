import { KeyRound } from "lucide-react";
import { useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { passkeysSupported, signInWithPasskey } from "../passkey.api.js";

export function PasskeyButton({ onSignedIn }: { onSignedIn: () => void }) {
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setFailed(false);
    setPending(true);
    try {
      await signInWithPasskey();
      onSignedIn();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  if (!passkeysSupported()) {
    return null;
  }

  return (
    <div className="space-y-3">
      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        disabled={pending}
        onClick={() => void handleClick()}
      >
        <KeyRound /> Sign in with a passkey
      </Button>
      {failed && <Alert>Signing in with a passkey didn't work. Try again.</Alert>}
    </div>
  );
}
