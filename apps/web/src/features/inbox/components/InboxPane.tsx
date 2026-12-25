import type { MyMailbox } from "@hamptermail/shared";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { Button } from "../../../components/ui/Button.js";
import { MessageFilters } from "../../mail/components/MessageFilters.js";
import { mailKeys } from "../../mail/hooks/mail-keys.js";
import type { InboxSearch } from "../inbox-search.js";
import { InboxList } from "./InboxList.js";
import { NewMessageButton } from "./NewMessageButton.js";

interface InboxPaneProps {
  mailboxes: MyMailbox[];
  place: InboxSearch;
  onChange: (change: Partial<InboxSearch>) => void;
}

export function InboxPane({ mailboxes, place, onChange }: InboxPaneProps) {
  const client = useQueryClient();
  const isFetching = useIsFetching({ queryKey: mailKeys.inboxes }) > 0;
  return (
    <>
      <header className="space-y-3 border-b border-border p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate font-semibold">All inboxes</h1>
            <p className="truncate text-xs text-text-muted">{mailboxes.length} mailboxes</p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Check for new mail"
              disabled={isFetching}
              onClick={() => void client.invalidateQueries({ queryKey: mailKeys.inboxes })}
            >
              <RefreshCw />
            </Button>
            <NewMessageButton
              mailboxes={mailboxes}
              onChoose={(mailbox) => {
                onChange({ mailbox, message: undefined, compose: { kind: "new" } });
              }}
            />
          </div>
        </div>
        <MessageFilters
          value={place.filter ?? "all"}
          onChange={(filter) => {
            onChange({ filter, message: undefined });
          }}
        />
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <InboxList mailboxes={mailboxes} place={place} />
      </div>
    </>
  );
}
