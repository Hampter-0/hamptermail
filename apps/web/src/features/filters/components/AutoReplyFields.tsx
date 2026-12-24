import type { AutoReply } from "@hamptermail/shared";
import { FormField } from "../../../components/ui/FormField.js";
import { Switch } from "../../../components/ui/Switch.js";
import { TextareaField } from "../../../components/ui/TextareaField.js";
import type { FieldErrors } from "../../../lib/form.js";
import { firstDayValue, lastDayValue } from "../reply-period.js";

export function AutoReplyFields({ start, errors }: { start: AutoReply; errors: FieldErrors }) {
  return (
    <>
      <Switch name="enabled" label="Send automatic answers" defaultChecked={start.enabled} />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="First day"
          name="firstDay"
          type="date"
          defaultValue={firstDayValue(start)}
          hint="Leave empty to start right away."
          error={errors.startsAt}
        />
        <FormField
          label="Last day"
          name="lastDay"
          type="date"
          defaultValue={lastDayValue(start)}
          hint="Leave empty to keep going until you turn it off."
          error={errors.endsAt}
        />
      </div>
      <FormField
        label="Subject"
        name="subject"
        defaultValue={start.subject}
        hint='Leave empty for "Auto:" and the original subject.'
        error={errors.subject}
      />
      <TextareaField
        label="Message"
        name="message"
        defaultValue={start.message}
        error={errors.message}
      />
      <FormField
        label="Aliases"
        name="addresses"
        defaultValue={start.addresses.join(", ")}
        placeholder="info@example.com, sales@example.com"
        hint="Other addresses that arrive in this mailbox. Without them, mail to an alias gets no answer."
        error={errors.addresses}
      />
      <FormField
        label="Days between answers"
        name="days"
        inputMode="numeric"
        defaultValue={start.days}
        hint="Someone who writes more often gets one answer in this many days."
        error={errors.days}
      />
    </>
  );
}
