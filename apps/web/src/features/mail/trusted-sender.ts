import type { Message } from "@hamptermail/shared";

// Whose choice about images counts. A fake shouldn't get the images you allowed for the real one.
export function trustedSender({ from, warnings }: Message) {
  if (warnings.length > 0) {
    return undefined;
  }
  return from[0]?.address;
}
