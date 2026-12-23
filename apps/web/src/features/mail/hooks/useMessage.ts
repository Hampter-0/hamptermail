import { useQuery } from "@tanstack/react-query";
import { readMessage, type MessageLocation } from "../mail.api.js";
import { mailKeys } from "./mail-keys.js";

export function useMessage(location: MessageLocation) {
  return useQuery({
    queryKey: mailKeys.message(location),
    queryFn: () => readMessage(location),
    // The text of a message never changes, only its flags.
    staleTime: 5 * 60_000,
  });
}
