import type { MyMailbox } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { ChevronDown, Inbox } from "lucide-react";
import { navItemClasses } from "../../../components/ui/nav-item-classes.js";

export function MailboxLinks({ mailboxes }: { mailboxes: MyMailbox[] }) {
  if (mailboxes.length === 0) {
    return null;
  }
  return (
    <details open className="group">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 px-2.5 pb-1.5 text-xs text-text-muted hover:text-text [&::-webkit-details-marker]:hidden">
        <ChevronDown className="size-4 -rotate-90 transition-transform group-open:rotate-0" />
        Mailboxes
      </summary>
      <nav aria-label="Mailboxes" className="space-y-0.5">
        {mailboxes.map(({ id, displayName }) => (
          <Link
            key={id}
            to="/mail/$mailboxId"
            params={{ mailboxId: id }}
            className={navItemClasses}
          >
            <Inbox /> <span className="truncate">{displayName}</span>
          </Link>
        ))}
      </nav>
    </details>
  );
}
