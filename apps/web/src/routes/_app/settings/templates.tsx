import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { TemplatesPage } from "../../../features/templates/components/TemplatesPage.js";
import { listTemplates } from "../../../features/templates/templates.api.js";

export const Route = createFileRoute("/_app/settings/templates")({
  staticData: { title: "Templates" },
  loader: () => listTemplates(),
  component: TemplatesRoute,
});

function TemplatesRoute() {
  const mailboxes = useLoaderData({ from: "/_app" }).mailboxes;
  return <TemplatesPage templates={Route.useLoaderData()} mailboxes={mailboxes} />;
}
