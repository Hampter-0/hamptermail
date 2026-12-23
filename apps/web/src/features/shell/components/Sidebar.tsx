import type { MyMailbox, SessionUser } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { LayoutGrid, Settings } from "lucide-react";
import { navItemClasses } from "../../../components/ui/nav-item-classes.js";
import { SignOutButton } from "../../auth/components/SignOutButton.js";
import { Brand } from "./Brand.js";
import { MailboxLinks } from "./MailboxLinks.js";

export interface SidebarProps {
  user: SessionUser;
  mailboxes: MyMailbox[];
}

export function Sidebar({ user, mailboxes }: SidebarProps) {
  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto px-2.5 py-4">
      <Brand />
      <nav aria-label="Main" className="space-y-0.5">
        <Link to="/" activeOptions={{ exact: true }} className={navItemClasses}>
          <LayoutGrid /> Overview
        </Link>
        <Link to="/settings" className={navItemClasses}>
          <Settings /> Settings
        </Link>
      </nav>
      <MailboxLinks mailboxes={mailboxes} />
      <div className="mt-auto space-y-0.5 border-t border-border pt-3">
        <div className="px-2.5 pb-1.5">
          <p className="truncate text-sm">{user.name}</p>
          <p className="truncate text-xs text-text-muted">{user.email}</p>
        </div>
        <SignOutButton />
      </div>
    </div>
  );
}
