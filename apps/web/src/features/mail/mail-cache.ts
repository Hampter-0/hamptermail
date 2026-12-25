import type { ChangeFlagsInput, Message } from "@hamptermail/shared";
import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import { mailKeys } from "./hooks/mail-keys.js";
import type { FolderLocation } from "./mail.api.js";

interface Row {
  uid: number;
  // Only search results say this. The others are all in the folder of their list.
  folder?: string;
  // Only in the list of all inboxes.
  mailboxId?: string;
}

type ChangeRow = (row: Row) => Row[];

function updatePages(client: QueryClient, queryKey: unknown[], change: ChangeRow) {
  client.setQueriesData<InfiniteData<{ messages: Row[] }>>({ queryKey }, (data) => {
    if (!data) {
      return undefined;
    }
    const pages = data.pages.map((page) => ({ ...page, messages: page.messages.flatMap(change) }));
    return { ...data, pages };
  });
}

// Changes these messages in the lists of their folder, and where a search found them.
function updateLists(
  client: QueryClient,
  { mailboxId, folder }: FolderLocation,
  uids: number[],
  change: ChangeRow,
) {
  function changeRow(row: Row) {
    const isHere = (row.folder ?? folder) === folder && (row.mailboxId ?? mailboxId) === mailboxId;
    if (!isHere || !uids.includes(row.uid)) {
      return [row];
    }
    return change(row);
  }
  updatePages(client, mailKeys.lists({ mailboxId, folder }), changeRow);
  updatePages(client, mailKeys.searches(mailboxId), changeRow);
  if (folder === "INBOX") {
    updatePages(client, mailKeys.inboxes, changeRow);
  }
}

export function removeFromLists(client: QueryClient, location: FolderLocation, uids: number[]) {
  updateLists(client, location, uids, () => []);
}

export function changeInLists(
  client: QueryClient,
  location: FolderLocation,
  uids: number[],
  flags: ChangeFlagsInput,
) {
  updateLists(client, location, uids, (row) => [{ ...row, ...flags }]);
}

export function changeOpenMessages(
  client: QueryClient,
  location: FolderLocation,
  uids: number[],
  flags: ChangeFlagsInput,
) {
  for (const uid of uids) {
    client.setQueryData<Message>(
      mailKeys.message({ ...location, uid }),
      (message) => message && { ...message, ...flags },
    );
  }
}
