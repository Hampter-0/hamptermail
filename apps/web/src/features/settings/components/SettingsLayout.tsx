import { Outlet } from "@tanstack/react-router";
import { PageHeader } from "../../../components/ui/PageHeader.js";
import { TabLinks, type TabLink } from "../../../components/ui/TabLinks.js";

const personalTabs: TabLink[] = [
  { to: "/settings/account", label: "Account" },
  { to: "/settings/preferences", label: "Preferences" },
  { to: "/settings/security", label: "Security" },
  { to: "/settings/notifications", label: "Notifications" },
  { to: "/settings/signatures", label: "Signatures" },
  { to: "/settings/templates", label: "Templates" },
  { to: "/settings/filters", label: "Filters" },
  { to: "/settings/out-of-office", label: "Out of office" },
];

const adminTabs: TabLink[] = [
  { to: "/settings/users", label: "Users" },
  { to: "/settings/mailboxes", label: "Mailboxes" },
  { to: "/settings/domains", label: "Domains" },
  { to: "/settings/updates", label: "Updates" },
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
