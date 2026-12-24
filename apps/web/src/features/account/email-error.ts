import { ApiError } from "../../lib/api.js";

const texts: Partial<Record<string, string>> = {
  INVALID_PASSWORD: "That's not your password.",
  TOO_MANY_TRIES: "Too many wrong passwords. Wait 15 minutes and try again.",
  EMAIL_TAKEN: "Someone else already signs in with this address.",
  USES_EMAIL_CODES:
    "Your sign-in codes go to your current address. Turn off two-step verification under Security first.",
};

export function emailErrorText(error: unknown) {
  const fallback = "Could not change your address. Try again.";
  if (error instanceof ApiError) {
    return texts[error.code ?? ""] ?? fallback;
  }
  return fallback;
}
