import type { MyMailbox } from "@hamptermail/shared";
import { lazy, Suspense } from "react";
import { cn } from "../../../lib/cn.js";
import { useMailActions } from "../hooks/useMailActions.js";
import type { MailSearch } from "../mail-search.js";
import { ListPane } from "./ListPane.js";
import { MessagePane } from "./MessagePane.js";
import { NoticeBar } from "./NoticeBar.js";

// The editor is big, and most of the time you only read.
const ComposePane = lazy(async () => {
  const { ComposePane } = await import("../../compose/components/ComposePane.js");
  return { default: ComposePane };
});

interface MailPageProps {
  mailbox: MyMailbox;
  place: MailSearch;
  onChange: (change: Partial<MailSearch>) => void;
}

// List and message side by side. On a small screen you see one of them.
export function MailPage({ mailbox, place, onChange }: MailPageProps) {
  const { folder, message: uid, compose } = place;
  const isReading = uid !== undefined;
  const isPaneOpen = isReading || compose !== undefined;
  const location = { mailboxId: mailbox.id, folder };

  function closeMessage() {
    onChange({ message: undefined });
  }

  function closeComposer() {
    // Saving a draft gives it a new number, so the old one can't be shown again.
    if (compose?.kind === "draft") {
      onChange({ compose: undefined, message: undefined });
      return;
    }
    onChange({ compose: undefined });
  }

  const actions = useMailActions(location, (gone) => {
    if (isReading && gone.includes(uid)) {
      closeMessage();
    }
  });

  return (
    <div data-fill-page className="flex min-h-0 min-w-0 flex-1">
      <section
        aria-label="Message list"
        className={cn(
          "flex w-full min-w-0 flex-col border-border lg:w-96 lg:shrink-0 lg:border-r",
          isPaneOpen && "hidden lg:flex",
        )}
      >
        <ListPane mailbox={mailbox} place={place} actions={actions} onChange={onChange} />
      </section>
      <section
        aria-label="Reading pane"
        className={cn("min-w-0 flex-1 overflow-y-auto", !isPaneOpen && "hidden lg:block")}
      >
        {compose && (
          <Suspense fallback={<p className="px-8 py-6 text-sm text-text-muted">Loading…</p>}>
            <ComposePane
              key={`${folder} ${compose.kind} ${String(compose.uid)}`}
              mailbox={mailbox}
              folder={folder}
              compose={compose}
              actions={actions}
              onClose={closeComposer}
            />
          </Suspense>
        )}
        {isReading && !compose && (
          <MessagePane
            key={`${folder} ${String(uid)}`}
            location={{ ...location, uid }}
            actions={actions}
            rights={mailbox.rights}
            onCompose={(kind) => {
              onChange({ compose: { kind, uid } });
            }}
            onClose={closeMessage}
          />
        )}
        {!isPaneOpen && (
          <p className="px-8 py-24 text-center text-sm text-text-muted">
            Pick a message to read it.
          </p>
        )}
      </section>
      {actions.notice && <NoticeBar notice={actions.notice} onDismiss={actions.dismissNotice} />}
    </div>
  );
}
