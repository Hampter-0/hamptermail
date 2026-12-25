import type { MyMailbox } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { Inbox } from "lucide-react";
import { navItemClasses } from "../../../components/ui/nav-item-classes.js";
import { UnreadBadge } from "../../mail/components/UnreadBadge.js";
import { useUnreadCount } from "../../mail/hooks/useUnreadCount.js";

export function AllInboxesLink({ mailboxes }: { mailboxes: MyMailbox[] }) {
  return (
    <Link to="/inbox" className={navItemClasses}>
      <Inbox />
      All inboxes
      <UnreadBadge count={useUnreadCount(mailboxes)} />
    </Link>
  );
}
