import { useQuery } from "@tanstack/react-query";
import { isPhoneApp, phoneGetsPush } from "../../../lib/phone.js";

// The app finds out a moment after you turn notifications on.
const ASK_AGAIN_MS = 3000;

export function usePhoneGetsPush() {
  const { data = false } = useQuery({
    queryKey: ["phone-gets-push"],
    queryFn: phoneGetsPush,
    enabled: isPhoneApp(),
    refetchInterval: ASK_AGAIN_MS,
  });
  return data;
}
