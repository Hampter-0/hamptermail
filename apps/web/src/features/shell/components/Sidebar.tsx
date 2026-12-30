import type { MyMailbox, SessionUser } from "@hamptermail/shared";
import { Link } from "@tanstack/react-router";
import { Home, Settings, Users } from "lucide-react";
import { navItemClasses } from "../../../components/ui/nav-item-classes.js";
import { UserMenu } from "../../auth/components/UserMenu.js";
import { UpdateLink } from "../../updates/components/UpdateLink.js";
import { Brand } from "./Brand.js";
import { MailboxLinks } from "./MailboxLinks.js";

export interface SidebarProps {
  user: SessionUser;
  mailboxes: MyMailbox[];
}

export function Sidebar({ user, mailboxes }: SidebarProps) {
  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto border-r border-border bg-panel p-3">
      <Brand />
      <nav aria-label="Main" className="flex flex-col gap-0.5">
        <Link to="/" activeOptions={{ exact: true }} className={navItemClasses}>
          <Home /> Overview
        </Link>
        <Link to="/contacts" className={navItemClasses}>
          <Users /> Contacts
        </Link>
      </nav>
      <MailboxLinks mailboxes={mailboxes} />
      <div className="mt-auto">
        {user.role === "admin" && <UpdateLink />}
        <Link to="/settings" className={navItemClasses}>
          <Settings /> Settings
        </Link>
        <div className="mt-2 border-t border-border pt-2">
          <UserMenu user={user} />
        </div>
      </div>
    </div>
  );
}
