import { useChangePreferences, usePreferences } from "../../preferences/hooks/usePreferences.js";

// Whether images from this sender may load without asking.
export function useImageSender(sender = "") {
  const { imageSenders } = usePreferences();
  const { change } = useChangePreferences();
  const address = sender.toLowerCase();
  return {
    isTrusted: imageSenders.includes(address),
    trust: () => {
      change({ imageSenders: [...imageSenders, address] });
    },
  };
}
