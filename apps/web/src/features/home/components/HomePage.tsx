import type { MyMailbox, SessionUser } from "@hamptermail/shared";
import { PageHeader } from "../../../components/ui/PageHeader.js";
import { MailboxCard } from "./MailboxCard.js";
import { NoMailboxes } from "./NoMailboxes.js";

function MailboxGrid({ mailboxes }: { mailboxes: MyMailbox[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {mailboxes.map((mailbox) => (
        <MailboxCard key={mailbox.id} mailbox={mailbox} />
      ))}
    </div>
  );
}

export function HomePage({ user, mailboxes }: { user: SessionUser; mailboxes: MyMailbox[] }) {
  let content = <MailboxGrid mailboxes={mailboxes} />;
  if (mailboxes.length === 0) {
    content = <NoMailboxes isAdmin={user.role === "admin"} />;
  }

  return (
    <>
      <PageHeader title={`Hi ${user.name}`} description="The mailboxes you can use." />
      <div className="px-5 pb-8 md:px-8">{content}</div>
    </>
  );
}
