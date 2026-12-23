import { useQuery } from "@tanstack/react-query";
import { listFolders } from "../mail.api.js";
import { CHECK_MAIL_MS, mailKeys } from "./mail-keys.js";

export function useFolders(mailboxId: string) {
  return useQuery({
    queryKey: mailKeys.folders(mailboxId),
    queryFn: () => listFolders(mailboxId),
    refetchInterval: CHECK_MAIL_MS,
  });
}
