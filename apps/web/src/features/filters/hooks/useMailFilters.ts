import type { FilterSettings, MailFilters } from "@hamptermail/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getFilters, saveFilters } from "../filters.api.js";

export type FilterChanges = Partial<Pick<FilterSettings, "filters" | "autoReply">> & {
  keepOtherScript?: boolean;
};

export function useMailFilters(mailboxId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["filters", mailboxId];
  const { data, error, refetch } = useQuery({
    queryKey,
    queryFn: () => getFilters(mailboxId),
    retry: false,
    // A refresh would throw away what you're typing.
    refetchOnWindowFocus: false,
  });

  async function save(changes: FilterChanges) {
    const current = queryClient.getQueryData<MailFilters>(queryKey);
    if (!current) {
      return;
    }
    const { filters, autoReply, otherScript, version } = current;
    const keepOtherScript = otherScript?.enabled ?? false;
    const input = { filters, autoReply, keepOtherScript, version, ...changes };
    queryClient.setQueryData(queryKey, await saveFilters(mailboxId, input));
  }

  return { current: data, error, retry: () => void refetch(), save };
}
