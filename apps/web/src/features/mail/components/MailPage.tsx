import type { MyMailbox } from "@hamptermail/shared";
import { useListQuery } from "../hooks/useListQuery.js";
import { useNeighbours } from "../hooks/useNeighbours.js";
import type { MailSearch } from "../mail-search.js";
import { ListPane } from "./ListPane.js";
import { MailScreen } from "./MailScreen.js";

interface MailPageProps {
  mailbox: MyMailbox;
  place: MailSearch;
  onChange: (change: Partial<MailSearch>) => void;
}

export function MailPage({ mailbox, place, onChange }: MailPageProps) {
  const query = useListQuery(mailbox.id, place);
  const findNeighbour = useNeighbours(query, place);

  function step(direction: 1 | -1, gone?: number[]) {
    const next = findNeighbour(direction, gone);
    if (next) {
      onChange(next);
    }
    return next !== undefined;
  }

  return (
    <MailScreen
      mailbox={mailbox}
      place={place}
      onChange={onChange}
      onStep={step}
      list={(actions) => (
        <ListPane
          mailbox={mailbox}
          place={place}
          query={query}
          actions={actions}
          onChange={onChange}
        />
      )}
    />
  );
}
