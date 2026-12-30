import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { checkForUpdates, getUpdateStatus } from "../updates.api.js";

const updatesQuery = queryOptions({
  queryKey: ["updates"],
  queryFn: getUpdateStatus,
  staleTime: 60 * 60_000,
});

export function useUpdateStatus() {
  return useQuery(updatesQuery);
}

export function useCheckForUpdates() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: checkForUpdates,
    onSuccess: (status) => {
      client.setQueryData(updatesQuery.queryKey, status);
    },
  });
}
