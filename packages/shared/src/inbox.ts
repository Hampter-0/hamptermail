import { z } from "zod";
import { mailLoginFailureSchema } from "./mailboxes.js";
import { messageFilterSchema, messageSummarySchema } from "./mail.js";

// A message in the inbox of one of your mailboxes.
export const inboxMessageSchema = messageSummarySchema.extend({ mailboxId: z.string() });

export const inboxQuerySchema = z.object({
  filter: messageFilterSchema.default("all"),
  // How many you already have of each mailbox, like "id:50,id:12".
  skip: z
    .string()
    .max(10_000)
    .regex(/^([\w-]{1,64}:\d{1,7}(,(?=.)|$))*$/)
    .default(""),
});

export const inboxPageSchema = z.object({
  // Of all mailboxes together, newest first.
  messages: z.array(inboxMessageSchema),
  hasMore: z.boolean(),
  // Mailboxes that didn't work right now. The others still show.
  failed: z.array(z.object({ mailboxId: z.string(), reason: mailLoginFailureSchema })),
});

export type InboxMessage = z.infer<typeof inboxMessageSchema>;
export type InboxQuery = z.infer<typeof inboxQuerySchema>;
export type InboxPage = z.infer<typeof inboxPageSchema>;
