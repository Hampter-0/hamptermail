import { z } from "zod";
import { emailSchema } from "./auth.js";
import { updateUserSchema } from "./users.js";

// The browser makes pictures small first, so this is plenty.
export const MAX_PICTURE_BYTES = 500_000;

export const saveNameSchema = updateUserSchema.pick({ name: true });

export const changeEmailSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});

export const twoFactorMethodSchema = z.enum(["app", "email"]);

export const accountSchema = z.object({
  // Whether this server is set up to send email.
  canEmail: z.boolean(),
  twoFactorMethod: twoFactorMethodSchema.nullable(),
});

export type ChangeEmailInput = z.infer<typeof changeEmailSchema>;
export type Account = z.infer<typeof accountSchema>;
