import type { SessionUser } from "@hamptermail/shared";
import { useRouter } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Avatar } from "../../../components/ui/Avatar.js";
import { Button } from "../../../components/ui/Button.js";
import { SettingsSection } from "../../../components/ui/SettingsSection.js";
import { removePicture, savePicture } from "../account.api.js";
import { makeSquare } from "../make-square.js";

export function PictureSettings({ user }: { user: SessionUser }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function run(task: () => Promise<void>, failureText: string) {
    setFailure(undefined);
    setPending(true);
    try {
      await task();
      await router.invalidate();
    } catch {
      setFailure(failureText);
    }
    setPending(false);
  }

  function upload(file: File | undefined) {
    if (!file) {
      return;
    }
    void run(
      async () => savePicture(await makeSquare(file)),
      "Could not use this file. Pick a JPG, PNG or WebP picture.",
    );
  }

  return (
    <SettingsSection title="Picture" description="Other people on this Hamptermail see it too.">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-4">
          <Avatar name={user.name} image={user.image} size="lg" />
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={pending}
              onClick={() => {
                input.current?.click();
              }}
            >
              Upload picture
            </Button>
            {user.image && (
              <Button
                variant="ghost"
                disabled={pending}
                onClick={() => void run(removePicture, "Could not remove it. Try again.")}
              >
                Remove
              </Button>
            )}
          </div>
          <input
            ref={input}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            aria-label="Picture"
            className="hidden"
            onChange={(event) => {
              upload(event.target.files?.[0]);
              // So picking the same file again counts too.
              event.target.value = "";
            }}
          />
        </div>
        {failure && <Alert>{failure}</Alert>}
      </div>
    </SettingsSection>
  );
}
