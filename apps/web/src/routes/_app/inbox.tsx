import { createFileRoute, useLoaderData, useRouter } from "@tanstack/react-router";
import { InboxPage } from "../../features/inbox/components/InboxPage.js";
import { parseInboxSearch, type InboxSearch } from "../../features/inbox/inbox-search.js";

export const Route = createFileRoute("/_app/inbox")({
  staticData: { title: "All inboxes" },
  validateSearch: parseInboxSearch,
  component: InboxRoute,
});

function InboxRoute() {
  const place = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const { pathname } = Route.useMatch();
  const { user } = Route.useRouteContext();
  const { mailboxes } = useLoaderData({ from: "/_app" });

  function change(update: Partial<InboxSearch>) {
    // You may be on your way to another page already, when something like sending is done.
    if (router.latestLocation.pathname === pathname) {
      void navigate({ search: (previous) => ({ ...previous, ...update }) });
    }
  }

  return (
    <InboxPage
      mailboxes={mailboxes}
      isAdmin={user.role === "admin"}
      place={place}
      onChange={change}
    />
  );
}
