import { createFileRoute, notFound } from "@tanstack/react-router";
import { MailboxPage } from "../../features/mailboxes/components/MailboxPage.js";
import { listMyMailboxes } from "../../features/mailboxes/mailboxes.api.js";

export const Route = createFileRoute("/_app/mail/$mailboxId")({
  staticData: { title: "Mailbox" },
  loader: async ({ params }) => {
    const mailbox = (await listMyMailboxes()).find(({ id }) => id === params.mailboxId);
    if (!mailbox) {
      throw notFound();
    }
    return mailbox;
  },
  component: MailboxRoute,
});

function MailboxRoute() {
  return <MailboxPage mailbox={Route.useLoaderData()} />;
}
