import type { MailFilters, MyMailbox } from "@hamptermail/shared";
import type { ReactNode } from "react";
import { MailProblem } from "../../mail/components/MailProblem.js";
import { filterErrorText } from "../filters.api.js";
import { useMailFilters, type FilterChanges } from "../hooks/useMailFilters.js";
import { OtherScriptNotice } from "./OtherScriptNotice.js";

export interface FilterPageProps {
  mailbox: MyMailbox;
  current: MailFilters;
  save: (changes: FilterChanges) => Promise<void>;
}

interface MailboxFiltersProps {
  mailbox: MyMailbox;
  children: (props: FilterPageProps) => ReactNode;
}

export function MailboxFilters({ mailbox, children }: MailboxFiltersProps) {
  const { current, error, retry, save } = useMailFilters(mailbox.id);
  if (error) {
    return <MailProblem error={error} text={filterErrorText(error)} onRetry={retry} />;
  }
  if (!current) {
    return <p className="text-sm text-text-muted">Loading…</p>;
  }
  return (
    <>
      <OtherScriptNotice current={current} save={save} />
      {children({ mailbox, current, save })}
    </>
  );
}
