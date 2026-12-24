import type { ChangePreferencesInput, Preferences } from "@hamptermail/shared";
import {
  QueryClient,
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from "@tanstack/react-query";
import { changePreferences, fetchPreferences } from "../preferences.api.js";

const preferencesQuery = queryOptions({
  queryKey: ["preferences"],
  queryFn: fetchPreferences,
  staleTime: Infinity,
  gcTime: Infinity,
});

// They're already there before the first page shows, so nothing jumps around.
export function createQueryClient(preferences: Preferences) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  client.setQueryDefaults(preferencesQuery.queryKey, { gcTime: Infinity });
  client.setQueryData(preferencesQuery.queryKey, preferences);
  return client;
}

export function usePreferences() {
  return useSuspenseQuery(preferencesQuery).data;
}

export function useChangePreferences() {
  const client = useQueryClient();
  const { mutate, isError } = useMutation({
    mutationFn: changePreferences,
    onMutate: (change: ChangePreferencesInput) => {
      client.setQueryData(
        preferencesQuery.queryKey,
        (current) => current && { ...current, ...change },
      );
    },
    onError: () => client.invalidateQueries({ queryKey: preferencesQuery.queryKey }),
  });
  return { change: mutate, isError };
}
