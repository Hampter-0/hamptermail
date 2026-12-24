import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { NotificationsPage } from "../../../features/notifications/components/NotificationsPage.js";

export const Route = createFileRoute("/_app/settings/notifications")({
  staticData: { title: "Notifications" },
  component: NotificationsRoute,
});

function NotificationsRoute() {
  return <NotificationsPage mailboxes={useLoaderData({ from: "/_app" }).mailboxes} />;
}
