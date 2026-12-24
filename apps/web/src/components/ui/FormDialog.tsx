import { useRouter } from "@tanstack/react-router";
import { useState, type ReactNode, type SubmitEvent } from "react";
import type { z } from "zod";
import { fieldErrors, formValues, type FieldErrors } from "../../lib/form.js";
import { Alert } from "./Alert.js";
import { Button } from "./Button.js";
import { Dialog } from "./Dialog.js";

interface FormDialogProps<Input, Saved> {
  title: string;
  description?: string;
  // Without one it opens right away, for a dialog you choose from a menu.
  trigger?: ReactNode;
  onClose?: () => void;
  submitLabel: string;
  schema: z.ZodType<Input>;
  // For fields that need more than their plain text value, such as checkboxes.
  readForm?: (form: HTMLFormElement) => unknown;
  onSave: (input: Input) => Promise<Saved>;
  // Shown instead of the form after saving; without it the dialog just closes.
  renderSaved?: (saved: Saved) => ReactNode;
  failureText: (error: unknown) => string;
  children: (errors: FieldErrors) => ReactNode;
}

export function FormDialog<Input, Saved>({
  title,
  description,
  trigger,
  onClose,
  submitLabel,
  schema,
  readForm = formValues,
  onSave,
  renderSaved,
  failureText,
  children,
}: FormDialogProps<Input, Saved>) {
  const router = useRouter();
  const [open, setOpen] = useState(trigger === undefined);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string>();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ReactNode>();

  function changeOpen(next: boolean) {
    setOpen(next);
    setErrors({});
    setFailure(undefined);
    setResult(undefined);
    if (!next) {
      onClose?.();
    }
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    // A dialog opened from inside another form would submit that one too.
    event.stopPropagation();
    const parsed = schema.safeParse(readForm(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setErrors({});
    setFailure(undefined);
    setPending(true);
    try {
      const saved = await onSave(parsed.data);
      setResult(renderSaved?.(saved));
      setOpen(renderSaved !== undefined);
      await router.invalidate();
      if (!renderSaved) {
        onClose?.();
      }
    } catch (error) {
      setFailure(failureText(error));
    }
    setPending(false);
  }

  let content = result;
  if (!result) {
    content = (
      <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)} noValidate>
        {children(errors)}
        {failure && <Alert>{failure}</Alert>}
        <Button type="submit" className="w-full" disabled={pending}>
          {submitLabel}
        </Button>
      </form>
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={changeOpen}
      title={title}
      description={description}
      trigger={trigger}
    >
      {content}
    </Dialog>
  );
}
