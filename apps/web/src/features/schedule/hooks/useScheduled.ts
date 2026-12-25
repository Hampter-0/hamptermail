import { useQuery } from "@tanstack/react-query";
import { CHECK_MAIL_MS, mailKeys } from "../../mail/hooks/mail-keys.js";
import { listScheduled } from "../schedule.api.js";

// What still has to go out. Only drafts can be planned, so other folders don't have to ask.
export function useScheduled(mailboxId: string, isDrafts: boolean) {
  const { data = [] } = useQuery({
    queryKey: mailKeys.scheduled(mailboxId),
    queryFn: () => listScheduled(mailboxId),
    enabled: isDrafts,
    refetchInterval: CHECK_MAIL_MS,
  });
  return data;
}
