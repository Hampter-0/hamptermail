import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { FiltersPage } from "../../../features/filters/components/FiltersPage.js";
import { FilterMailboxPage } from "../../../features/filters/components/FilterMailboxPage.js";

export const Route = createFileRoute("/_app/settings/filters")({
  staticData: { title: "Filters" },
  component: FiltersRoute,
});

function FiltersRoute() {
  return (
    <FilterMailboxPage mailboxes={useLoaderData({ from: "/_app" }).mailboxes}>
      {(props) => <FiltersPage {...props} />}
    </FilterMailboxPage>
  );
}
