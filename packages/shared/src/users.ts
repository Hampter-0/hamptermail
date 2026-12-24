import { z } from "zod";
import { emailSchema, roleSchema } from "./auth.js";

const nameSchema = z.string().trim().min(1, "Enter a name").max(80);

export const updateUserSchema = z.object({ name: nameSchema, role: roleSchema });

export const inviteUserSchema = updateUserSchema.extend({ email: emailSchema });

export const managedUserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  twoFactorEnabled: z.boolean(),
  image: z.string().nullish(),
  // Invited, but hasn't chosen a password yet.
  pending: z.boolean(),
});

export const inviteSchema = z.object({ url: z.string() });

export type Role = z.infer<typeof roleSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type InviteUserInput = z.infer<typeof inviteUserSchema>;
export type ManagedUser = z.infer<typeof managedUserSchema>;
export type Invite = z.infer<typeof inviteSchema>;
