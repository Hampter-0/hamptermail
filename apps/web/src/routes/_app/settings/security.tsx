import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { getAccount } from "../../../features/account/account.api.js";
import { SecurityPage } from "../../../features/security/components/SecurityPage.js";
import { listPasskeys } from "../../../features/security/passkeys.api.js";

export const Route = createFileRoute("/_app/settings/security")({
  staticData: { title: "Security" },
  loader: async () => {
    const [passkeys, account] = await Promise.all([listPasskeys(), getAccount()]);
    return { passkeys, account };
  },
  component: SecurityRoute,
});

const appRoute = getRouteApi("/_app");

function SecurityRoute() {
  const { user } = Route.useRouteContext();
  const { mailboxes } = appRoute.useLoaderData();
  const isOwnMailbox = mailboxes.some(({ address }) => address === user.email);
  return <SecurityPage {...Route.useLoaderData()} email={user.email} isOwnMailbox={isOwnMailbox} />;
}
