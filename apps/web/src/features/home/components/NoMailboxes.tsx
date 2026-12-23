import { Inbox } from "lucide-react";
import { ButtonLink } from "../../../components/ui/ButtonLink.js";
import { EmptyState } from "../../../components/ui/EmptyState.js";

export function NoMailboxes({ isAdmin }: { isAdmin: boolean }) {
  if (!isAdmin) {
    return (
      <EmptyState
        icon={<Inbox />}
        title="No mailboxes yet"
        description="You don't have access to a mailbox yet. Ask your admin."
      />
    );
  }
  return (
    <EmptyState
      icon={<Inbox />}
      title="No mailboxes yet"
      description="Link an account from your mail server to get started."
      action={
        <ButtonLink to="/settings/mailboxes" size="sm">
          Go to mailboxes
        </ButtonLink>
      }
    />
  );
}
