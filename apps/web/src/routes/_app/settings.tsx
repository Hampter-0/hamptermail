import { createFileRoute } from "@tanstack/react-router";
import { SettingsLayout } from "../../features/settings/components/SettingsLayout.js";

export const Route = createFileRoute("/_app/settings")({
  staticData: { title: "Settings" },
  component: SettingsRoute,
});

function SettingsRoute() {
  const { user } = Route.useRouteContext();
  return <SettingsLayout isAdmin={user.role === "admin"} />;
}
