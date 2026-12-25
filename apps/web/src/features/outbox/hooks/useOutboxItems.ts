import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ApiError } from "../../../lib/api.js";
import { holdMessage, takeBackMessage } from "../../compose/compose.api.js";
import { sendProblemText } from "../../compose/problem-text.js";
import { sentText } from "../../compose/sent-text.js";
import { refreshMailbox } from "../../mail/refresh-mailbox.js";
import type { NewOutboxItem, OutboxItem } from "../outbox-context.js";
import { waitForResult } from "../wait-for-result.js";

function newId() {
  return crypto.getRandomValues(new Uint32Array(3)).join("-");
}

function failureText(error: unknown) {
  if (error instanceof ApiError && error.status !== 404) {
    return sendProblemText(error);
  }
  return "Couldn't find out if this was sent. Look in Sent before you try again.";
}

// The messages on their way out. The server does the waiting, so closing the page is fine.
export function useOutboxItems(onReopen: (item: OutboxItem) => void) {
  const client = useQueryClient();
  const [items, setItems] = useState<OutboxItem[]>([]);

  function change(id: string, update: Partial<OutboxItem>) {
    setItems((current) =>
      current.map((item) => {
        if (item.id !== id) {
          return item;
        }
        return { ...item, ...update };
      }),
    );
  }

  function remove(id: string) {
    setItems((current) => current.filter((item) => item.id !== id));
  }

  async function follow({ id, mailboxId }: OutboxItem) {
    try {
      const sent = await waitForResult(mailboxId, id);
      change(id, { state: "sent", text: sentText(sent), canUndo: false });
    } catch (error) {
      if (error instanceof ApiError && error.code === "TAKEN_BACK") {
        return;
      }
      change(id, { state: "failed", text: failureText(error), canUndo: false });
    }
    await refreshMailbox(client, mailboxId);
  }

  async function send({ mailboxId, draftUid, message, seconds }: NewOutboxItem) {
    const id = newId();
    await holdMessage(mailboxId, { ...message, draftUid, id, seconds });
    const item: OutboxItem = {
      id,
      mailboxId,
      draftUid,
      state: "waiting",
      text: "Sending…",
      canUndo: true,
    };
    setItems((current) => [...current, item]);
    void follow(item);
  }

  async function undo(item: OutboxItem) {
    change(item.id, { canUndo: false });
    try {
      await takeBackMessage(item.mailboxId, item.id);
    } catch {
      // It just left. How that went is about to come in.
      return;
    }
    remove(item.id);
    onReopen(item);
  }

  return { items, send, undo, remove };
}
