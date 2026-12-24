import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { AutoReplyPage } from "../../../features/filters/components/AutoReplyPage.js";
import { FilterMailboxPage } from "../../../features/filters/components/FilterMailboxPage.js";

export const Route = createFileRoute("/_app/settings/out-of-office")({
  staticData: { title: "Out of office" },
  component: AutoReplyRoute,
});

function AutoReplyRoute() {
  return (
    <FilterMailboxPage mailboxes={useLoaderData({ from: "/_app" }).mailboxes}>
      {(props) => <AutoReplyPage {...props} />}
    </FilterMailboxPage>
  );
}
