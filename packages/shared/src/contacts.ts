import { z } from "zod";
import { EMAIL_ADDRESS } from "./compose.js";
import { mailAddressSchema } from "./mail-address.js";

export const updateContactSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(200),
  address: z
    .string()
    .trim()
    .toLowerCase()
    .max(320)
    .regex(EMAIL_ADDRESS, "Enter a valid email address"),
});

export const addContactSchema = updateContactSchema.extend({
  // Null keeps it to yourself.
  mailboxId: z.uuid().nullable(),
});

export const MAX_IMPORTED_CONTACTS = 5000;

export const importContactsSchema = z.object({
  mailboxId: z.uuid().nullable(),
  contacts: z
    .array(updateContactSchema)
    .min(1, "Pick a file with contacts first")
    .max(MAX_IMPORTED_CONTACTS, `You can import ${String(MAX_IMPORTED_CONTACTS)} at a time`),
});

// The others were already there.
export const importedContactsSchema = z.object({ added: z.number() });

export const contactSchema = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string(),
  mailboxId: z.string().nullable(),
  canEdit: z.boolean(),
});

export const suggestionQuerySchema = z.object({ search: z.string().trim().min(1).max(200) });

export const suggestionSchema = mailAddressSchema.extend({
  // From mail you sent, not from the contacts, so you can make Hamptermail forget it.
  remembered: z.boolean(),
});

export type UpdateContactInput = z.infer<typeof updateContactSchema>;
export type AddContactInput = z.infer<typeof addContactSchema>;
export type ImportContactsInput = z.infer<typeof importContactsSchema>;
export type ImportedContacts = z.infer<typeof importedContactsSchema>;
export type Contact = z.infer<typeof contactSchema>;
export type Suggestion = z.infer<typeof suggestionSchema>;
