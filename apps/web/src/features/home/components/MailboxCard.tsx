import type { MyMailbox } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { Inbox } from "lucide-react";

function rightsText({ rights }: MyMailbox) {
  if (rights.canSend) {
    return "Read and send";
  }
  return "Read only";
}

export function MailboxCard({ mailbox }: { mailbox: MyMailbox }) {
  return (
    <Link
      to="/mail/$mailboxId"
      params={{ mailboxId: mailbox.id }}
      className="flex flex-col gap-4 rounded-xl border border-border bg-panel-raised/50 bg-linear-to-br from-accent/10 to-transparent to-40% p-4 transition-colors hover:border-text-muted/40"
    >
      <Inbox className="size-6 text-accent-soft" />
      <div className="min-w-0">
        <h2 className="truncate font-medium">{mailbox.displayName}</h2>
        <p className="truncate text-sm text-text-muted">{mailbox.address}</p>
      </div>
      <p className="text-xs text-text-muted">{rightsText(mailbox)}</p>
    </Link>
  );
}
