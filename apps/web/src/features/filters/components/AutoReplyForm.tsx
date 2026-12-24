import { autoReplySchema, type AutoReply } from "@hamptermail/shared";
import { useState, type SubmitEvent } from "react";
import { Alert } from "../../../components/ui/Alert.js";
import { Button } from "../../../components/ui/Button.js";
import { fieldErrors, type FieldErrors } from "../../../lib/form.js";
import { useSaving } from "../hooks/useSaving.js";
import { readAutoReplyForm } from "../read-auto-reply-form.js";
import { AutoReplyFields } from "./AutoReplyFields.js";

interface AutoReplyFormProps {
  autoReply: AutoReply;
  onSave: (input: AutoReply) => Promise<void>;
}

export function AutoReplyForm({ autoReply, onSave }: AutoReplyFormProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saved, setSaved] = useState(false);
  const { pending, failure, run } = useSaving();

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    const parsed = autoReplySchema.safeParse(readAutoReplyForm(event.currentTarget));
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    run(async () => {
      await onSave(parsed.data);
      setSaved(true);
    });
  }

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={handleSubmit}
      onChange={() => {
        setSaved(false);
      }}
    >
      <AutoReplyFields start={autoReply} errors={errors} />
      {failure && <Alert>{failure}</Alert>}
      {saved && <Alert tone="success">Saved.</Alert>}
      <Button type="submit" disabled={pending}>
        Save
      </Button>
    </form>
  );
}
