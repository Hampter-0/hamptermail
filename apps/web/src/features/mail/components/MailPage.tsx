import type { MyMailbox } from "@hamptermail/shared";
import { cn } from "../../../lib/cn.js";
import type { MailSearch } from "../mail-search.js";
import { ListPane } from "./ListPane.js";
import { MessagePane } from "./MessagePane.js";

interface MailPageProps {
  mailbox: MyMailbox;
  place: MailSearch;
  onChange: (change: Partial<MailSearch>) => void;
}

// List and message side by side. On a small screen you see one of them.
export function MailPage({ mailbox, place, onChange }: MailPageProps) {
  const { folder, message: uid } = place;
  const isReading = uid !== undefined;
  return (
    <div data-fill-page className="flex min-h-0 flex-1">
      <section
        aria-label="Message list"
        className={cn(
          "flex w-full min-w-0 flex-col border-border lg:w-96 lg:shrink-0 lg:border-r",
          isReading && "hidden lg:flex",
        )}
      >
        <ListPane mailbox={mailbox} place={place} onChange={onChange} />
      </section>
      <section
        aria-label="Reading pane"
        className={cn("min-w-0 flex-1 overflow-y-auto", !isReading && "hidden lg:block")}
      >
        {isReading && (
          <MessagePane
            key={`${folder} ${String(uid)}`}
            location={{ mailboxId: mailbox.id, folder, uid }}
            onClose={() => {
              onChange({ message: undefined });
            }}
          />
        )}
        {!isReading && (
          <p className="px-8 py-24 text-center text-sm text-text-muted">
            Pick a message to read it.
          </p>
        )}
      </section>
    </div>
  );
}
