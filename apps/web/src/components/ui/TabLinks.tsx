import { Link, type LinkProps } from "@tanstack/react-router";

export interface TabLink {
  to: LinkProps["to"];
  label: string;
}

export function TabLinks({ tabs, label }: { tabs: TabLink[]; label: string }) {
  return (
    <nav
      aria-label={label}
      className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg border border-border p-1 [scrollbar-width:none]"
    >
      {tabs.map((tab) => (
        <Link
          key={tab.label}
          to={tab.to}
          className="shrink-0 rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-text-muted transition-colors hover:text-text data-[status=active]:bg-panel-raised data-[status=active]:text-text"
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
