import type { Logger } from "../../config/logger.js";
import type { Mailer } from "./mailer.js";

// A mail server that's down shouldn't stop you from signing in or changing your settings.
export function createSafeMailer(mailer: Mailer, log: Logger): Mailer {
  return {
    send: async (email) => {
      try {
        await mailer.send(email);
      } catch (error) {
        log.error({ err: error, subject: email.subject }, "Could not send email");
      }
    },
  };
}
