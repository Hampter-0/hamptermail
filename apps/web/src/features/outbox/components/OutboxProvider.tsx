import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { mailKeys } from "../../mail/hooks/mail-keys.js";
import { listFolders } from "../../mail/mail.api.js";
import { useOutboxItems } from "../hooks/useOutboxItems.js";
import { OutboxContext, type OutboxItem } from "../outbox-context.js";
import { OutboxNotice } from "./OutboxNotice.js";

// Around the whole app, so you can still undo after you went somewhere else.
export function OutboxProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const navigate = useNavigate();

  async function openDraft({ mailboxId, draftUid }: OutboxItem) {
    const folders = await client.query({
      queryKey: mailKeys.folders(mailboxId),
      queryFn: () => listFolders(mailboxId),
    });
    const drafts = folders.find(({ role }) => role === "drafts")?.path ?? "Drafts";
    await navigate({
      to: "/mail/$mailboxId",
      params: { mailboxId },
      search: { folder: drafts, message: draftUid, compose: { kind: "draft", uid: draftUid } },
    });
  }

  const { items, send, undo, remove } = useOutboxItems((item) => void openDraft(item));

  return (
    <OutboxContext value={{ send }}>
      {children}
      {/* Above the notice of the mail page on a phone, and next to it on a big screen. */}
      <div className="pointer-events-none fixed inset-x-4 bottom-18 z-30 flex flex-col items-center gap-2 sm:bottom-4 sm:items-end [&>*]:pointer-events-auto">
        {items.map((item) => (
          <OutboxNotice
            key={item.id}
            item={item}
            onUndo={() => void undo(item)}
            onOpenDraft={() => {
              remove(item.id);
              void openDraft(item);
            }}
            onDismiss={() => {
              remove(item.id);
            }}
          />
        ))}
      </div>
    </OutboxContext>
  );
}
