import type { Domain } from "@hamptermail/shared";
import { Button } from "../../../components/ui/Button.js";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.js";
import { ListRow } from "../../../components/ui/ListRow.js";
import { ApiError } from "../../../lib/api.js";
import { removeDomain } from "../domains.api.js";
import { DomainDialog } from "./DomainDialog.js";

function mailboxCount(count: number) {
  if (count === 1) {
    return "1 mailbox";
  }
  return `${String(count)} mailboxes`;
}

function failureText(error: unknown) {
  if (error instanceof ApiError && error.status === 409) {
    return "This domain still has mailboxes. Remove those first.";
  }
  return "Could not remove the domain. Try again.";
}

export function DomainRow({ domain }: { domain: Domain }) {
  return (
    <ListRow
      title={domain.name}
      description={`${domain.host} · ${mailboxCount(domain.mailboxCount)}`}
      actions={
        <>
          <DomainDialog
            domain={domain}
            trigger={
              <Button variant="ghost" size="sm" aria-label={`Edit ${domain.name}`}>
                Edit
              </Button>
            }
          />
          <ConfirmDialog
            title={`Remove ${domain.name}?`}
            description="Hamptermail forgets this domain. Nothing changes on the mail server."
            submitLabel="Remove domain"
            failureText={failureText}
            onConfirm={() => removeDomain(domain.id)}
            trigger={
              <Button variant="ghost" size="sm" aria-label={`Remove ${domain.name}`}>
                Remove
              </Button>
            }
          />
        </>
      }
    />
  );
}
