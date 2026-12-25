import type { Message } from "@hamptermail/shared";
import { MailX } from "lucide-react";
import { useState } from "react";
import { Button } from "../../../components/ui/Button.js";
import { buttonClasses } from "../../../components/ui/button-classes.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { nameOf } from "../format.js";
import type { MailActions } from "../hooks/useMailActions.js";
import { unsubscribe, type MessageLocation } from "../mail.api.js";

interface UnsubscribeButtonProps {
  location: MessageLocation;
  message: Message;
  actions: MailActions;
}

function failureText() {
  return "The sender didn't accept it. Look for an unsubscribe link in the message itself.";
}

export function UnsubscribeButton({ location, message, actions }: UnsubscribeButtonProps) {
  const [isDone, setIsDone] = useState(false);
  const [sender] = message.from;
  const option = message.unsubscribe;
  if (!option || !sender || isDone) {
    return null;
  }
  if (option.kind === "link") {
    return (
      <a
        href={option.url}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClasses({ variant: "secondary", size: "sm" })}
      >
        <MailX /> Unsubscribe
      </a>
    );
  }
  return (
    <ConfirmDialog
      title={`Unsubscribe from ${nameOf(sender)}?`}
      description="This tells the sender to stop, for everyone who uses this mailbox. It can take a few days."
      submitLabel="Unsubscribe"
      failureText={failureText}
      trigger={
        <Button variant="secondary" size="sm">
          <MailX /> Unsubscribe
        </Button>
      }
      onConfirm={async () => {
        await unsubscribe(location);
        actions.notify(`Unsubscribed from ${nameOf(sender)}.`);
        setIsDone(true);
      }}
    />
  );
}
