import { Outlet } from "@tanstack/react-router";
import { PageHeader } from "../../../components/ui/PageHeader.js";
import { TabLinks, type TabLink } from "../../../components/ui/TabLinks.js";

const personalTabs: TabLink[] = [
  { to: "/settings/security", label: "Security" },
  { to: "/settings/notifications", label: "Notifications" },
  { to: "/settings/signatures", label: "Signatures" },
  { to: "/settings/templates", label: "Templates" },
];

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
      <PageHeader title="Settings" />
      <TabLinks label="Settings" tabs={tabsFor(isAdmin)} />
      <div className="max-w-3xl px-6 py-8 md:px-10">
        <Outlet />
      </div>
    </>
  );
}
