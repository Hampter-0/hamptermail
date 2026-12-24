import type { ListedMessage } from "@hamptermail/shared";

export interface ConversationGroup {
  id: number;
  // The newest one, which stands for all of them.
  latest: ListedMessage;
  older: ListedMessage[];
}

export function groupMessages(messages: ListedMessage[]): ConversationGroup[] {
  const groups = new Map<number, ConversationGroup>();
  for (const message of messages) {
    const group = groups.get(message.conversation);
    if (group) {
      group.older.push(message);
    } else {
      groups.set(message.conversation, { id: message.conversation, latest: message, older: [] });
    }
  }
  return [...groups.values()];
}

// One row for the whole conversation, so nothing unread or starred stays hidden.
export function summarize({ latest, older }: ConversationGroup): ListedMessage {
  const all = [latest, ...older];
  return {
    ...latest,
    seen: all.every(({ seen }) => seen),
    flagged: all.some(({ flagged }) => flagged),
    hasAttachments: all.some(({ hasAttachments }) => hasAttachments),
  };
}

// The newest message of the next conversation, or of the previous one. Skips what is gone.
export function stepFrom(
  groups: ConversationGroup[],
  openUid: number | undefined,
  step: 1 | -1,
  gone: number[],
) {
  const open = groups.findIndex(({ latest, older }) =>
    [latest, ...older].some(({ uid }) => uid === openUid),
  );
  if (open === -1) {
    return groups.find(({ latest }) => !gone.includes(latest.uid))?.latest.uid;
  }
  let index = open + step;
  while (gone.includes(groups[index]?.latest.uid ?? -1)) {
    index += step;
  }
  return groups[index]?.latest.uid;
}
