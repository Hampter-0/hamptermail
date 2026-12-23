import { createFileRoute } from "@tanstack/react-router";
import { StatusPage } from "../features/status/components/StatusPage.js";
import { getHealth } from "../features/status/status.api.js";

export const Route = createFileRoute("/")({
  loader: () => getHealth(),
  component: HomeRoute,
});

function HomeRoute() {
  return <StatusPage health={Route.useLoaderData()} />;
}
