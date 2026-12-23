import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "../../features/home/components/HomePage.js";

export const Route = createFileRoute("/_app/")({ component: HomeRoute });

function HomeRoute() {
  const { user } = Route.useRouteContext();
  return <HomePage name={user.name} />;
}
