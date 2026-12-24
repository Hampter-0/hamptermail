import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "./auth.js";
import { linkMailboxSchema } from "./mailboxes.js";

// bcrypt ignores everything after 72 bytes, and some characters take more than one.
const MAX_PASSWORD_BYTES = 72;

function countBytes(text: string) {
  return encodeURIComponent(text).replaceAll(/%[0-9A-F]{2}/g, "x").length;
}

export const accountPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Use at least ${String(PASSWORD_MIN_LENGTH)} characters`)
  .refine((password) => countBytes(password) <= MAX_PASSWORD_BYTES, `Use a shorter password`);

export const createAccountSchema = linkMailboxSchema.extend({ password: accountPasswordSchema });

export const changeAccountPasswordSchema = z.object({ password: accountPasswordSchema });

// "off" when Hamptermail wasn't given the mail server's settings folder.
export const serverAccountsStatusSchema = z.enum(["off", "not-found", "read-only", "ready"]);

export const serverAccountsSchema = z.object({
  status: serverAccountsStatusSchema,
  addresses: z.array(z.string()),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type ServerAccountsStatus = z.infer<typeof serverAccountsStatusSchema>;
export type ServerAccounts = z.infer<typeof serverAccountsSchema>;
