import { createFileRoute, notFound, useLoaderData } from "@tanstack/react-router";
import { MailPage } from "../../features/mail/components/MailPage.js";
import { parseMailSearch } from "../../features/mail/mail-search.js";

export const Route = createFileRoute("/_app/mail/$mailboxId")({
  staticData: { title: "Mail" },
  validateSearch: parseMailSearch,
  component: MailRoute,
});

function MailRoute() {
  const { mailboxId } = Route.useParams();
  const place = Route.useSearch();
  const navigate = Route.useNavigate();
  const mailbox = useLoaderData({ from: "/_app" }).mailboxes.find(({ id }) => id === mailboxId);
  if (!mailbox) {
    throw notFound();
  }
  return (
    <MailPage
      key={mailbox.id}
      mailbox={mailbox}
      place={place}
      onChange={(change) => void navigate({ search: (previous) => ({ ...previous, ...change }) })}
    />
  );
}
