import { passkey } from "@better-auth/passkey";
import { twoFactor } from "better-auth/plugins";

export function authPlugins() {
  return [
    // No emailed codes: the inbox they'd arrive in may be one you need to sign in here to read.
    twoFactor(),
    passkey({
      // A passkey skips the password and the code, so the device has to check it's really you.
      authenticatorSelection: { residentKey: "required", userVerification: "required" },
    }),
  ];
}
