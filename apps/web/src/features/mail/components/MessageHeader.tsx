import type { MailAddress, Message } from "@hamptermail/shared";
import { formatFullDate, namesOf, subjectLabel } from "../format.js";

function fullAddress({ name, address }: MailAddress) {
  if (!name) {
    return address;
  }
  return `${name} <${address}>`;
}

export function MessageHeader({ message }: { message: Message }) {
  // The address too, because anyone can pick any name.
  const sender = message.from.map(fullAddress).join(", ");
  return (
    <header className="space-y-3">
      <h2 className="text-xl font-semibold tracking-tight wrap-anywhere">
        {subjectLabel(message.subject)}
      </h2>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
        <p className="font-medium wrap-anywhere">{sender}</p>
        <time dateTime={message.date} className="text-xs text-text-muted">
          {formatFullDate(message.date)}
        </time>
      </div>
      <p className="text-xs text-text-muted wrap-anywhere">
        To {namesOf(message.to)}
        {message.cc.length > 0 && `, cc ${namesOf(message.cc)}`}
      </p>
    </header>
  );
}
