import { Outlet } from "@tanstack/react-router";
import { TabLinks, type TabLink } from "../../../components/ui/TabLinks.js";

const tabs: TabLink[] = [{ to: "/settings/security", label: "Security" }];

export function SettingsLayout() {
  return (
    <main className="mx-auto max-w-3xl py-6">
      <h1 className="px-6 pb-4 text-2xl font-semibold">Settings</h1>
      <TabLinks label="Settings" tabs={tabs} />
      <div className="px-6 py-8">
        <Outlet />
      </div>
    </main>
  );
}
