import type { MyMailbox } from "@hamptermail/shared";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { UnreadBadge } from "../../mail/components/UnreadBadge.js";
import { useUnreadCount } from "../../mail/hooks/useUnreadCount.js";
import { toggleDomain, useIsDomainClosed } from "../closed-domains.js";

interface DomainGroupProps {
  domain: string;
  mailboxes: MyMailbox[];
  children: ReactNode;
}

export function DomainGroup({ domain, mailboxes, children }: DomainGroupProps) {
  const isClosed = useIsDomainClosed(domain);
  const unread = useUnreadCount(mailboxes);
  let icon = <ChevronDown />;
  if (isClosed) {
    icon = <ChevronRight />;
  }
  return (
    <div className="pt-2">
      <button
        type="button"
        aria-expanded={!isClosed}
        onClick={() => {
          toggleDomain(domain);
        }}
        className="flex h-8 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-xs text-text-muted transition-colors hover:bg-white/5 hover:text-text [&_svg]:size-4 [&_svg]:shrink-0"
      >
        {icon}
        <span className="truncate">{domain}</span>
        {isClosed && <UnreadBadge count={unread} />}
      </button>
      {!isClosed && <div className="space-y-0.5 pl-3">{children}</div>}
    </div>
  );
}
