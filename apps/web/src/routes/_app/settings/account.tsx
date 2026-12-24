import { createFileRoute } from "@tanstack/react-router";
import { AccountPage } from "../../../features/account/components/AccountPage.js";

export const Route = createFileRoute("/_app/settings/account")({
  staticData: { title: "Account" },
  component: AccountRoute,
});

function AccountRoute() {
  const { user } = Route.useRouteContext();
  return <AccountPage user={user} />;
}
