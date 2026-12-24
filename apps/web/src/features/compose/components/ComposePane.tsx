import type { MyMailbox } from "@hamptermail/shared";
import { useQuery } from "@tanstack/react-query";
import { MailProblem } from "../../mail/components/MailProblem.js";
import type { MailActions } from "../../mail/hooks/useMailActions.js";
import type { ComposeSearch } from "../../mail/mail-search.js";
import { newMessage } from "../compose-start.js";
import { loadStart } from "../load-start.js";
import { ComposeForm } from "./ComposeForm.js";

interface ComposePaneProps {
  mailbox: MyMailbox;
  folder: string;
  compose: ComposeSearch;
  actions: MailActions;
  onClose: () => void;
}

export function ComposePane({ mailbox, folder, compose, actions, onClose }: ComposePaneProps) {
  const { kind, uid } = compose;
  const { data, error, refetch } = useQuery({
    queryKey: ["compose", mailbox.id, folder, kind, uid],
    queryFn: () => {
      if (kind === "new" || uid === undefined) {
        return newMessage;
      }
      return loadStart(kind, { mailboxId: mailbox.id, folder, uid }, mailbox.address);
    },
    // Loading it again would throw away what you typed, and next time it has to start fresh.
    staleTime: Infinity,
    gcTime: 0,
  });

  if (data) {
    return <ComposeForm mailbox={mailbox} start={data} actions={actions} onClose={onClose} />;
  }
  if (error) {
    return <MailProblem error={error} onRetry={() => void refetch()} />;
  }
  return <p className="px-8 py-6 text-sm text-text-muted">Loading…</p>;
}
