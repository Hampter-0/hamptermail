import { createFileRoute } from "@tanstack/react-router";
import { redirectUnlessAdmin } from "../../../features/auth/require-admin.js";
import { DomainsPage } from "../../../features/domains/components/DomainsPage.js";
import { listDomains } from "../../../features/domains/domains.api.js";

export const Route = createFileRoute("/_app/settings/domains")({
  staticData: { title: "Domains" },
  beforeLoad: redirectUnlessAdmin,
  loader: () => listDomains(),
  component: DomainsRoute,
});

function DomainsRoute() {
  return <DomainsPage domains={Route.useLoaderData()} />;
}
