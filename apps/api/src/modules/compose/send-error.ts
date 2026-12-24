import type { SendFailure } from "@hamptermail/shared";

export class SendError extends Error {
  constructor(
    readonly reason: SendFailure,
    message = "Could not send the message",
  ) {
    super(message);
  }
}
