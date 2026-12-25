import type { MyMailbox } from "@hamptermail/shared";
import { useQuery } from "@tanstack/react-query";
import { useRouteContext } from "@tanstack/react-router";
import { MailProblem } from "../../mail/components/MailProblem.js";
import type { MailActions } from "../../mail/hooks/useMailActions.js";
import type { ComposeSearch } from "../../mail/mail-search.js";
import { fillVariables } from "../../templates/variables.js";
import { cancelSchedule } from "../../schedule/schedule.api.js";
import { newMessage, withSignature } from "../compose-start.js";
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
  const { user } = useRouteContext({ from: "/_app" });
  const signature = fillVariables(mailbox.signature, { user, mailbox });
  const { data, error, refetch } = useQuery({
    queryKey: ["compose", mailbox.id, folder, kind, uid],
    queryFn: async () => {
      if (kind === "new" || uid === undefined) {
        return withSignature(newMessage, signature);
      }
      const location = { mailboxId: mailbox.id, folder, uid };
      const start = await loadStart(kind, location, mailbox.address);
      // A draft already has it.
      if (kind === "draft") {
        // Or the old version would leave while you're still changing it.
        if (await cancelSchedule(mailbox.id, uid)) {
          actions.notify("This isn't planned anymore. Pick a time again when you're done.");
        }
        return start;
      }
      return withSignature(start, signature);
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
