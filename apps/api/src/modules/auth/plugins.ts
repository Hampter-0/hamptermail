import { passkey } from "@better-auth/passkey";
import { twoFactor } from "better-auth/plugins";
import type { AccountRepository } from "../account/account.repository.js";
import type { AuthEmails } from "./auth-emails.js";

export const SIGN_IN_CODE_MINUTES = 10;

export function authPlugins(
  emails: Pick<AuthEmails, "sendSignInCode">,
  accounts: Pick<AccountRepository, "usesApp">,
) {
  return [
    twoFactor({
      otpOptions: {
        period: SIGN_IN_CODE_MINUTES,
        storeOTP: "hashed",
        sendOTP: async ({ user, otp }) => {
          // Or getting into someone's inbox would be enough to get around their app.
          if (await accounts.usesApp(user.id)) {
            return;
          }
          await emails.sendSignInCode(user, otp);
        },
      },
    }),
    passkey({
      // A passkey skips the password and the code, so the device has to check it's really you.
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
    }),
  ];
}
