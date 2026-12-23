import { z } from "zod";
import { emailSchema, newPasswordSchema } from "./auth.js";

export const setupCodeSchema = z.object({
  code: z.string().trim().min(1, "Enter the setup code"),
});

export const setupSchema = setupCodeSchema.extend({
  name: z.string().trim().min(1, "Enter your name").max(80),
  email: emailSchema,
  password: newPasswordSchema,
});

export const setupStatusSchema = z.object({ required: z.boolean() });

export type SetupInput = z.infer<typeof setupSchema>;
export type SetupStatus = z.infer<typeof setupStatusSchema>;
