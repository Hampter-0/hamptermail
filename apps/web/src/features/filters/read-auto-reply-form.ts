import { formValues } from "../../lib/form.js";
import { periodOf } from "./reply-period.js";

function text(value: unknown) {
  if (typeof value === "string") {
    return value;
  }
  return "";
}

export function readAutoReplyForm(form: HTMLFormElement) {
  const { subject, message, days, addresses, firstDay, lastDay, enabled } = formValues(form);
  return {
    enabled: enabled !== undefined,
    subject,
    message,
    days,
    addresses: text(addresses)
      .split(/[\s,;]+/)
      .filter(Boolean),
    ...periodOf(text(firstDay), text(lastDay)),
  };
}
