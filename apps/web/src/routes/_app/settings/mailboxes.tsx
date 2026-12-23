import { createFileRoute } from "@tanstack/react-router";
import { redirectUnlessAdmin } from "../../../features/auth/require-admin.js";
import { listDomains } from "../../../features/domains/domains.api.js";
import { MailboxesPage } from "../../../features/mailboxes/components/MailboxesPage.js";
import { listMailboxes } from "../../../features/mailboxes/mailboxes.api.js";
import { listUsers } from "../../../features/users/users.api.js";

export const Route = createFileRoute("/_app/settings/mailboxes")({
  staticData: { title: "Mailboxes" },
  beforeLoad: redirectUnlessAdmin,
  loader: async () => {
    const [mailboxes, users, domains] = await Promise.all([
      listMailboxes(),
      listUsers(),
      listDomains(),
    ]);
    return { mailboxes, users, hasDomains: domains.length > 0 };
  },
  component: MailboxesRoute,
});

function MailboxesRoute() {
  return <MailboxesPage {...Route.useLoaderData()} />;
}
