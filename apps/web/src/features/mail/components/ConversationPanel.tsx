import { usePreferences } from "../../preferences/hooks/usePreferences.js";
import { useConversation } from "../hooks/useConversation.js";
import type { MailActions } from "../hooks/useMailActions.js";
import type { MessageLocation } from "../mail.api.js";
import { ConversationItem } from "./ConversationItem.js";

interface ConversationPanelProps {
  location: MessageLocation;
  actions: MailActions;
}

// The other messages it belongs with, also the answers in Sent.
export function ConversationPanel({ location, actions }: ConversationPanelProps) {
  const { markRead } = usePreferences();
  const { data: messages = [] } = useConversation(location);
  if (messages.length === 0) {
    return null;
  }
  return (
    <section aria-labelledby="conversation-title" className="space-y-2">
      <h2 id="conversation-title" className="text-sm font-medium">
        Also in this conversation
      </h2>
      <ul className="divide-y divide-border rounded-xl border border-border bg-panel">
        {messages.map((message) => (
          <ConversationItem
            key={`${message.folder} ${String(message.uid)}`}
            mailboxId={location.mailboxId}
            message={message}
            onOpen={() => {
              // The actions belong to the folder you're in.
              const canChange = message.folder === location.folder;
              if (!message.seen && canChange && markRead !== "never") {
                actions.changeFlags([message.uid], { seen: true });
              }
            }}
          />
        ))}
      </ul>
    </section>
  );
}
