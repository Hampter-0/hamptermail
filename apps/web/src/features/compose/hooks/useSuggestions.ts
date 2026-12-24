import type { Suggestion } from "@hamptermail/shared";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebounced } from "../../../lib/use-debounced.js";
import { findSuggestions, forgetAddress } from "../../contacts/contacts.api.js";

const none: Suggestion[] = [];

export function useSuggestions(mailboxId: string, search: string) {
  const queryClient = useQueryClient();
  const settled = useDebounced(search, 150);
  const { data = none } = useQuery({
    queryKey: ["suggestions", mailboxId, settled],
    queryFn: () => findSuggestions(mailboxId, settled),
    enabled: settled !== "",
  });

  async function forget(address: string) {
    await forgetAddress(mailboxId, address);
    await queryClient.invalidateQueries({ queryKey: ["suggestions", mailboxId] });
  }

  // Never show people for what you typed a moment ago, or Enter picks the wrong one.
  if (settled !== search) {
    return { suggestions: none, forget };
  }
  return { suggestions: data, forget };
}
