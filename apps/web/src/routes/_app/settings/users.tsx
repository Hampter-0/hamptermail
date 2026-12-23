import { createFileRoute } from "@tanstack/react-router";
import { redirectUnlessAdmin } from "../../../features/auth/require-admin.js";
import { UsersPage } from "../../../features/users/components/UsersPage.js";
import { listUsers } from "../../../features/users/users.api.js";

export const Route = createFileRoute("/_app/settings/users")({
  staticData: { title: "Users" },
  beforeLoad: redirectUnlessAdmin,
  loader: () => listUsers(),
  component: UsersRoute,
});

function UsersRoute() {
  const { user } = Route.useRouteContext();
  return <UsersPage users={Route.useLoaderData()} ownId={user.id} />;
}
