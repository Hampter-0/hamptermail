import type { ReactNode } from "react";
import { MobileSidebar } from "./MobileSidebar.js";
import { Sidebar, type SidebarProps } from "./Sidebar.js";

export function AppShell({ children, ...sidebar }: SidebarProps & { children: ReactNode }) {
  return (
    <div className="flex h-dvh flex-col md:flex-row">
      <MobileSidebar {...sidebar} />
      <aside className="hidden w-60 shrink-0 md:block">
        <Sidebar {...sidebar} />
      </aside>
      <main className="min-h-0 min-w-0 flex-1 overflow-y-auto border-t border-border bg-panel md:my-2 md:mr-2 md:rounded-xl md:border">
        {children}
      </main>
    </div>
  );
}
