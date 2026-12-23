import { messageFilterSchema } from "@hamptermail/shared";
import type { SearchSchemaInput } from "@tanstack/react-router";
import { z } from "zod";

const mailSearchSchema = z.object({
  folder: z.string().default("INBOX"),
  message: z.number().optional(),
  search: z.string().optional(),
  filter: messageFilterSchema.optional(),
});

export type MailSearch = z.output<typeof mailSearchSchema>;

// What the address bar says about where you are in a mailbox.
export function parseMailSearch(
  search: z.input<typeof mailSearchSchema> & SearchSchemaInput,
): MailSearch {
  const parsed = mailSearchSchema.safeParse(search);
  if (!parsed.success) {
    return { folder: "INBOX" };
  }
  return parsed.data;
}
