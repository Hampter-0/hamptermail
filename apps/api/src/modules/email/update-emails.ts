import type { Env } from "../../config/env.js";
import type { UpdateEmails } from "../updates/updates.service.js";
import { emailBrand } from "./email-brand.js";
import type { Mailer } from "./mailer.js";
import { updateAvailableEmail } from "./templates/update-available.js";

export function createUpdateEmails(mailer: Mailer, env: Env, current: string): UpdateEmails {
  return {
    sendUpdate: ({ email, name }, version) =>
      mailer.send(
        updateAvailableEmail({ brand: emailBrand(env), to: email, name, current, version }),
      ),
  };
}
