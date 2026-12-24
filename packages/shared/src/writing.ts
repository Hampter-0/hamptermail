import { z } from "zod";

const htmlSchema = z.string().max(50_000, "This is too long");

export const saveSignatureSchema = z.object({ html: htmlSchema });

export const updateTemplateSchema = z.object({
  name: z.string().trim().min(1, "Enter a name").max(80),
  html: htmlSchema.min(1, "Write something first"),
});

export const addTemplateSchema = updateTemplateSchema.extend({
  // Null keeps it to yourself.
  mailboxId: z.uuid().nullable(),
});

export const templateSchema = z.object({
  id: z.string(),
  name: z.string(),
  html: z.string(),
  mailboxId: z.string().nullable(),
  canEdit: z.boolean(),
});

export type SaveSignatureInput = z.infer<typeof saveSignatureSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type AddTemplateInput = z.infer<typeof addTemplateSchema>;
export type Template = z.infer<typeof templateSchema>;
