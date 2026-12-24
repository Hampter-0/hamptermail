import { useQuery } from "@tanstack/react-query";
import { readConversation, type MessageLocation } from "../mail.api.js";
import { mailKeys } from "./mail-keys.js";

export function useConversation(location: MessageLocation) {
  return useQuery({
    queryKey: mailKeys.conversation(location),
    queryFn: () => readConversation(location),
    staleTime: 60_000,
  });
}
