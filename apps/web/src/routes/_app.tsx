import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSessionUser } from "../features/auth/session.api.js";
import { listMyMailboxes } from "../features/mailboxes/mailboxes.api.js";
import { redirectToSetupIfNeeded } from "../features/setup/setup.api.js";
import { AppShell } from "../features/shell/components/AppShell.js";

export const Route = createFileRoute("/_app")({
  beforeLoad: async ({ location }) => {
    await redirectToSetupIfNeeded();
    const user = await getSessionUser();
    if (!user) {
      throw redirect({ to: "/login", search: { redirect: location.href } });
    }
    return { user };
  },
  loader: () => listMyMailboxes(),
  component: AppLayout,
});

function AppLayout() {
  const { user } = Route.useRouteContext();
  return (
    <AppShell user={user} mailboxes={Route.useLoaderData()}>
      <Outlet />
    </AppShell>
  );
}
