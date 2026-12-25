import type { MyMailbox } from "@hamptermail/shared";
import { useParams } from "@tanstack/react-router";
import { AllInboxesLink } from "../../inbox/components/AllInboxesLink.js";
import { MailboxNav } from "../../mail/components/MailboxNav.js";

export function MailboxLinks({ mailboxes }: { mailboxes: MyMailbox[] }) {
  const { mailboxId } = useParams({ strict: false });
  if (mailboxes.length === 0) {
    return null;
  }
  return (
    <section aria-label="Mailboxes" className="space-y-0.5">
      <h2 className="px-2 pb-1.5 text-xs text-text-muted">Mailboxes</h2>
      {mailboxes.length > 1 && <AllInboxesLink mailboxes={mailboxes} />}
      {mailboxes.map((mailbox) => (
        <MailboxNav key={mailbox.id} mailbox={mailbox} isOpen={mailbox.id === mailboxId} />
      ))}
    </section>
  );
}
