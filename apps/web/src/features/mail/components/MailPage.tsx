import type { MyMailbox } from "@hamptermail/shared";
import { lazy, Suspense, useState } from "react";
import { cn } from "../../../lib/cn.js";
import { usePreferences } from "../../preferences/hooks/usePreferences.js";
import { ShortcutsDialog } from "../../shortcuts/components/ShortcutsDialog.js";
import { useShortcuts } from "../../shortcuts/hooks/useShortcuts.js";
import { useListQuery } from "../hooks/useListQuery.js";
import { useMailActions } from "../hooks/useMailActions.js";
import { useNeighbours } from "../hooks/useNeighbours.js";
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

// List and message side by side. On a small screen you see one of them, or if you prefer that.
export function MailPage({ mailbox, place, onChange }: MailPageProps) {
  const { folder, message: uid, compose } = place;
  const isReading = uid !== undefined;
  const isPaneOpen = isReading || compose !== undefined;
  const location = { mailboxId: mailbox.id, folder };
  const { readingPane, afterMove, shortcuts } = usePreferences();
  const [showShortcuts, setShowShortcuts] = useState(false);
  const query = useListQuery(mailbox.id, place);
  const findNeighbour = useNeighbours(query);
  const isSplit = readingPane === "right";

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
    if (!isReading || !gone.includes(uid)) {
      return;
    }
    if (afterMove === "next") {
      onChange({ message: findNeighbour(uid, 1, gone) });
      return;
    }
    closeMessage();
  });

  function step(direction: 1 | -1) {
    const next = findNeighbour(uid, direction);
    if (next !== undefined) {
      onChange({ message: next });
    }
  }

  // While writing, keys belong to the message.
  useShortcuts(shortcuts && !compose, {
    j: () => {
      step(1);
    },
    k: () => {
      step(-1);
    },
    Escape: () => {
      if (isReading) {
        closeMessage();
      }
    },
    "?": () => {
      setShowShortcuts(true);
    },
  });

  return (
    <div data-fill-page className="flex min-h-0 min-w-0 flex-1">
      <section
        aria-label="Message list"
        className={cn(
          "flex w-full min-w-0 flex-col border-border",
          isSplit && "lg:w-96 lg:shrink-0 lg:border-r",
          isPaneOpen && "hidden",
          isPaneOpen && isSplit && "lg:flex",
        )}
      >
        <ListPane
          mailbox={mailbox}
          place={place}
          query={query}
          actions={actions}
          onChange={onChange}
        />
      </section>
      <section
        aria-label="Reading pane"
        className={cn(
          "min-w-0 flex-1 overflow-y-auto",
          !isPaneOpen && "hidden",
          !isPaneOpen && isSplit && "lg:block",
        )}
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
      <ShortcutsDialog open={showShortcuts} onOpenChange={setShowShortcuts} />
      {actions.notice && <NoticeBar notice={actions.notice} onDismiss={actions.dismissNotice} />}
    </div>
  );
}
