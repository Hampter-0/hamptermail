import { useState } from "react";
import { z } from "zod";
import { FormDialog } from "../../../components/ui/FormDialog.js";
import { FormField } from "../../../components/ui/FormField.js";
import { sendTimes, toFieldValue } from "../send-times.js";

interface PickTimeDialogProps {
  onPick: (time: Date) => void;
  onClose: () => void;
}

const timeSchema = z.object({
  // Without a time zone, so the browser reads it as your own time.
  time: z
    .string()
    .min(1, "Pick a date and a time")
    .transform((value) => new Date(value))
    .refine((time) => time.getTime() > Date.now(), "This time has passed already"),
});

export function PickTimeDialog({ onPick, onClose }: PickTimeDialogProps) {
  const [now] = useState(() => new Date());
  const suggestion = sendTimes(now).at(-1)?.time ?? now;
  return (
    <FormDialog
      title="Send later"
      submitLabel="Plan it"
      schema={timeSchema}
      onClose={onClose}
      failureText={() => "That didn't work. Try again."}
      onSave={({ time }) => {
        onPick(time);
        return Promise.resolve();
      }}
    >
      {(errors) => (
        <FormField
          label="Date and time"
          name="time"
          type="datetime-local"
          min={toFieldValue(now)}
          defaultValue={toFieldValue(suggestion)}
          error={errors.time}
        />
      )}
    </FormDialog>
  );
}
