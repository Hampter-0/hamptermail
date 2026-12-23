import { Outlet } from "@tanstack/react-router";
import { PageHeader } from "../../../components/ui/PageHeader.js";
import { TabLinks, type TabLink } from "../../../components/ui/TabLinks.js";

const personalTabs: TabLink[] = [{ to: "/settings/security", label: "Security" }];

const adminTabs: TabLink[] = [
  { to: "/settings/users", label: "Users" },
  { to: "/settings/mailboxes", label: "Mailboxes" },
  { to: "/settings/domains", label: "Domains" },
];

function tabsFor(isAdmin: boolean) {
  if (isAdmin) {
    return [...personalTabs, ...adminTabs];
  }
  return personalTabs;
}

export function SettingsLayout({ isAdmin }: { isAdmin: boolean }) {
  return (
    <>
      <PageHeader title="Settings" description="Your account and how Hamptermail works for you.">
        <TabLinks label="Settings" tabs={tabsFor(isAdmin)} />
      </PageHeader>
      <div className="max-w-3xl px-5 pt-2 pb-8 md:px-8">
        <Outlet />
      </div>
    </>
  );
}
