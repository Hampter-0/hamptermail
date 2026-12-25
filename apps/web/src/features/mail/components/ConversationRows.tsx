import type { ListedMessage } from "@hamptermail/shared";
import { useState, type DragEvent } from "react";
import { summarize, type ConversationGroup } from "../conversations.js";
import { ConversationToggle } from "./ConversationToggle.js";
import { MessageRow } from "./MessageRow.js";

interface ConversationRowsProps {
  group: ConversationGroup;
  openUid?: number;
  selected: number[];
  onToggle: (uids: number[], withShift: boolean) => void;
  // Missing when you can't move messages.
  onDragStart?: (uids: number[], event: DragEvent) => void;
  showRecipients: boolean;
  // When drafts go out by themselves, by their number.
  sendTimes: Map<number, string>;
}

// Closed it's one row, and ticking that takes the whole conversation.
export function ConversationRows({
  group,
  openUid,
  selected,
  onToggle,
  onDragStart,
  showRecipients,
  sendTimes,
}: ConversationRowsProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { latest, older } = group;

  function row(message: ListedMessage, uids: number[], isOlder: boolean) {
    return {
      message,
      isOlder,
      isOpen: openUid !== undefined && uids.includes(openUid),
      isSelected: uids.every((uid) => selected.includes(uid)),
      showRecipients,
      sendAt: sendTimes.get(message.uid),
      onToggle: (withShift: boolean) => {
        onToggle(uids, withShift);
      },
      onDragStart:
        onDragStart &&
        ((event: DragEvent) => {
          onDragStart(uids, event);
        }),
    };
  }

  if (older.length === 0) {
    return <MessageRow {...row(latest, [latest.uid], false)} />;
  }

  const toggle = (
    <ConversationToggle
      count={older.length + 1}
      isExpanded={isExpanded}
      onClick={() => {
        setIsExpanded(!isExpanded);
      }}
    />
  );
  if (!isExpanded) {
    const uids = [latest, ...older].map(({ uid }) => uid);
    return <MessageRow {...row(summarize(group), uids, false)} toggle={toggle} />;
  }
  return (
    <>
      <MessageRow {...row(latest, [latest.uid], false)} toggle={toggle} />
      {older.map((message) => (
        <MessageRow key={message.uid} {...row(message, [message.uid], true)} />
      ))}
    </>
  );
}
