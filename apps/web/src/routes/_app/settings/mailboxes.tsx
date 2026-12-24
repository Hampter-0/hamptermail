import { createFileRoute } from "@tanstack/react-router";
import { redirectUnlessAdmin } from "../../../features/auth/require-admin.js";
import { listDomains } from "../../../features/domains/domains.api.js";
import { MailboxesPage } from "../../../features/mailboxes/components/MailboxesPage.js";
import { listMailboxes } from "../../../features/mailboxes/mailboxes.api.js";
import { getServerAccounts } from "../../../features/mailboxes/server-accounts.api.js";
import { listUsers } from "../../../features/users/users.api.js";

export const Route = createFileRoute("/_app/settings/mailboxes")({
  staticData: { title: "Mailboxes" },
  beforeLoad: redirectUnlessAdmin,
  loader: async () => {
    const [mailboxes, users, domains, serverAccounts] = await Promise.all([
      listMailboxes(),
      listUsers(),
      listDomains(),
      getServerAccounts(),
    ]);
    return { mailboxes, users, serverAccounts, hasDomains: domains.length > 0 };
  },
  component: MailboxesRoute,
});

function MailboxesRoute() {
  return <MailboxesPage {...Route.useLoaderData()} />;
}
