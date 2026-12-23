import { createFileRoute } from "@tanstack/react-router";
import { SecurityPage } from "../../../features/security/components/SecurityPage.js";
import { listPasskeys } from "../../../features/security/passkeys.api.js";

export const Route = createFileRoute("/_app/settings/security")({
  staticData: { title: "Security" },
  loader: () => listPasskeys(),
  component: SecurityRoute,
});

function SecurityRoute() {
  const { user } = Route.useRouteContext();
  return <SecurityPage twoFactorEnabled={user.twoFactorEnabled} passkeys={Route.useLoaderData()} />;
}
