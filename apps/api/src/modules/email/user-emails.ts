import type { Env } from "../../config/env.js";
import { INVITE_TTL_DAYS } from "../users/invite-link.js";
import type { UserEmails } from "../users/users.service.js";
import { emailBrand } from "./email-brand.js";
import type { Mailer } from "./mailer.js";
import { inviteEmail } from "./templates/invite.js";

export function createUserEmails(mailer: Mailer, env: Env): UserEmails {
  return {
    sendInvite: ({ email, name }, url, invitedBy) =>
      mailer.send(
        inviteEmail({
          brand: emailBrand(env),
          to: email,
          name,
          invitedBy,
          url,
          expiresInDays: INVITE_TTL_DAYS,
        }),
      ),
  };
}
