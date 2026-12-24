import { z } from "zod";
import { emailSchema } from "./auth.js";

const displayNameSchema = z.string().trim().min(1, "Enter a name").max(80);

export const linkMailboxSchema = z.object({
  address: emailSchema,
  displayName: displayNameSchema,
  password: z.string().min(1, "Enter the mailbox password"),
});

export const updateMailboxSchema = z.object({
  displayName: displayNameSchema,
  // Empty keeps the current one.
  password: z.string(),
});

// Being on the list means you can read; these come on top of that.
export const mailboxRightsSchema = z.object({
  canSend: z.boolean(),
  canDelete: z.boolean(),
  canManageFolders: z.boolean(),
  canManageSettings: z.boolean(),
});

export const mailboxAccessSchema = mailboxRightsSchema.extend({ userId: z.uuid() });

export const saveMailboxAccessSchema = z.object({ access: z.array(mailboxAccessSchema) });

export const mailboxSchema = z.object({
  id: z.string(),
  address: z.string(),
  displayName: z.string(),
  access: z.array(mailboxAccessSchema),
});

export const myMailboxSchema = z.object({
  id: z.string(),
  address: z.string(),
  displayName: z.string(),
  signature: z.string(),
  rights: mailboxRightsSchema,
});

// Why Hamptermail couldn't sign in to a mailbox.
export const mailLoginFailureSchema = z.enum([
  "WRONG_PASSWORD",
  "UNREACHABLE",
  "UNTRUSTED_CERTIFICATE",
]);

export type LinkMailboxInput = z.infer<typeof linkMailboxSchema>;
export type UpdateMailboxInput = z.infer<typeof updateMailboxSchema>;
export type MailboxRights = z.infer<typeof mailboxRightsSchema>;
export type MailboxAccess = z.infer<typeof mailboxAccessSchema>;
export type Mailbox = z.infer<typeof mailboxSchema>;
export type MyMailbox = z.infer<typeof myMailboxSchema>;
export type MailLoginFailure = z.infer<typeof mailLoginFailureSchema>;
