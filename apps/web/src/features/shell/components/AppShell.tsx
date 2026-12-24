import type { ReactNode } from "react";
import { useLiveMail } from "../../mail/hooks/useLiveMail.js";
import { useUnreadTitle } from "../../mail/hooks/useUnreadTitle.js";
import { MobileSidebar } from "./MobileSidebar.js";
import { Sidebar, type SidebarProps } from "./Sidebar.js";

export function AppShell({ children, ...sidebar }: SidebarProps & { children: ReactNode }) {
  useLiveMail(sidebar.mailboxes);
  useUnreadTitle(sidebar.mailboxes);
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <MobileSidebar {...sidebar} />
      <aside className="hidden w-60 shrink-0 md:block">
        <Sidebar {...sidebar} />
      </aside>
      {/* A page such as the mail can ask to fill the screen exactly instead of scrolling. */}
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto pb-10 has-data-fill-page:flex has-data-fill-page:overflow-hidden has-data-fill-page:pb-0">
        {children}
      </main>
    </div>
  );
}
