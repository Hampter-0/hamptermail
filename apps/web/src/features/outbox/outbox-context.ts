import type { OutgoingMessage } from "@hamptermail/shared";
import { createContext } from "react";

export interface OutboxItem {
  id: string;
  mailboxId: string;
  // Stays in Drafts until the message is really gone.
  draftUid: number;
  state: "waiting" | "sent" | "failed";
  text: string;
  canUndo: boolean;
}

export interface NewOutboxItem {
  mailboxId: string;
  draftUid: number;
  message: OutgoingMessage;
  // How long you can still take it back.
  seconds: number;
}

export interface Outbox {
  // Fails when the server didn't get it.
  send: (item: NewOutboxItem) => Promise<void>;
}

export const OutboxContext = createContext<Outbox | undefined>(undefined);
