import type { SentMessage } from "@hamptermail/shared";
import { ApiError } from "../../lib/api.js";
import { waitForHeldMessage } from "../compose/compose.api.js";

const TRIES = 10;
const TRY_AGAIN_MS = 3000;

// The server knows how it went, so a phone that was away for a moment just asks again.
export async function waitForResult(
  mailboxId: string,
  id: string,
  tries = TRIES,
): Promise<SentMessage> {
  try {
    return await waitForHeldMessage(mailboxId, id);
  } catch (error) {
    if (error instanceof ApiError || tries <= 1) {
      throw error;
    }
  }
  await new Promise((resolve) => setTimeout(resolve, TRY_AGAIN_MS));
  return waitForResult(mailboxId, id, tries - 1);
}
