import { createFileRoute, useLoaderData } from "@tanstack/react-router";
import { ContactsPage } from "../../features/contacts/components/ContactsPage.js";
import { listContacts } from "../../features/contacts/contacts.api.js";

export const Route = createFileRoute("/_app/contacts")({
  staticData: { title: "Contacts" },
  loader: () => listContacts(),
  component: ContactsRoute,
});

function ContactsRoute() {
  const mailboxes = useLoaderData({ from: "/_app" }).mailboxes;
  return <ContactsPage contacts={Route.useLoaderData()} mailboxes={mailboxes} />;
}
