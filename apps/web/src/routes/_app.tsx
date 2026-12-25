import { QueryClientProvider } from "@tanstack/react-query";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { getSessionUser } from "../features/auth/session.api.js";
import { listMyMailboxes } from "../features/mailboxes/mailboxes.api.js";
import { OutboxProvider } from "../features/outbox/components/OutboxProvider.js";
import { createQueryClient } from "../features/preferences/hooks/usePreferences.js";
import { fetchPreferences } from "../features/preferences/preferences.api.js";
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
  loader: async () => {
    const [mailboxes, preferences] = await Promise.all([listMyMailboxes(), fetchPreferences()]);
    return { mailboxes, preferences };
  },
  // Don't ask again on every click inside a mailbox.
  staleTime: 60_000,
  component: AppLayout,
});

function AppLayout() {
  const { mailboxes, preferences } = Route.useLoaderData();
  // Lives as long as you're signed in, so the next person never sees your mail.
  const [queryClient] = useState(() => createQueryClient(preferences));
  const { user } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <AppShell user={user} mailboxes={mailboxes}>
        <OutboxProvider>
          <Outlet />
        </OutboxProvider>
      </AppShell>
    </QueryClientProvider>
  );
}
