import { createFileRoute, notFound, useLoaderData, useRouter } from "@tanstack/react-router";
import { MailPage } from "../../features/mail/components/MailPage.js";
import { parseMailSearch, type MailSearch } from "../../features/mail/mail-search.js";

export const Route = createFileRoute("/_app/mail/$mailboxId")({
  staticData: { title: "Mail" },
  validateSearch: parseMailSearch,
  component: MailRoute,
});

function MailRoute() {
  const { mailboxId } = Route.useParams();
  const place = Route.useSearch();
  const navigate = Route.useNavigate();
  const router = useRouter();
  const { pathname } = Route.useMatch();
  const mailbox = useLoaderData({ from: "/_app" }).mailboxes.find(({ id }) => id === mailboxId);
  if (!mailbox) {
    throw notFound();
  }

  function change(update: Partial<MailSearch>) {
    // You may be on your way to another page already, when something like sending is done.
    if (router.latestLocation.pathname === pathname) {
      void navigate({ search: (previous) => ({ ...previous, ...update }) });
    }
  }

  return <MailPage key={mailbox.id} mailbox={mailbox} place={place} onChange={change} />;
}
