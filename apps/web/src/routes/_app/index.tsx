import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { HomePage } from "../../features/home/components/HomePage.js";

export const Route = createFileRoute("/_app/")({ component: HomeRoute });

function HomeRoute() {
  const { user } = Route.useRouteContext();
  return <HomePage user={user} mailboxes={useLoaderData({ from: "/_app" }).mailboxes} />;
}
