import { messageFilterSchema } from "@hamptermail/shared";
import type { SearchSchemaInput } from "@tanstack/react-router";
import { z } from "zod";
import { composeSchema } from "../mail/mail-search.js";

const inboxSearchSchema = z.object({
  // The mailbox of what is open.
  mailbox: z.string().optional(),
  message: z.number().optional(),
  compose: composeSchema.optional(),
  filter: messageFilterSchema.optional(),
});

export type InboxSearch = z.output<typeof inboxSearchSchema>;

export function parseInboxSearch(
  search: z.input<typeof inboxSearchSchema> & SearchSchemaInput,
): InboxSearch {
  return inboxSearchSchema.safeParse(search).data ?? {};
}
