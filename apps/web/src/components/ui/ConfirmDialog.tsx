import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Alert } from "./Alert.js";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";

interface ConfirmDialogProps {
  title: string;
  description: string;
  trigger: ReactNode;
  submitLabel: string;
  failureText?: (error: unknown) => string;
  onConfirm: () => Promise<void>;
}

// "Are you sure?" for something that can't be undone; refreshes the page data afterwards.
export function ConfirmDialog({
  title,
  description,
  trigger,
  submitLabel,
  failureText = () => "That didn't work. Try again.",
  onConfirm,
}: ConfirmDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string>();

  async function handleConfirm() {
    setFailure(undefined);
    setPending(true);
    try {
      await onConfirm();
      setOpen(false);
      await router.invalidate();
    } catch (error) {
      setFailure(failureText(error));
    }
    setPending(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={setOpen}
      title={title}
      description={description}
      trigger={trigger}
      footer={
        <Button variant="danger" disabled={pending} onClick={() => void handleConfirm()}>
          {submitLabel}
        </Button>
      }
    >
      {failure && <Alert>{failure}</Alert>}
    </Dialog>
  );
}
