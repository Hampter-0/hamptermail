import type { MyMailbox } from "@hamptermail/shared";
import { MailOpen } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState.js";
import { PageHeader } from "../../../components/ui/PageHeader.js";

// Holds the place of the message list until reading mail is built.
export function MailboxPage({ mailbox }: { mailbox: MyMailbox }) {
  return (
    <>
      <PageHeader title={mailbox.displayName} description={mailbox.address} />
      <div className="px-5 pb-8 md:px-8">
        <EmptyState
          icon={<MailOpen />}
          title="Linked and ready"
          description="Reading mail in Hamptermail isn't built yet."
        />
      </div>
    </>
  );
}
