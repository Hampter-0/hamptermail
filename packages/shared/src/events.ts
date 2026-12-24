import { z } from "zod";

// Something changed in the inbox of this mailbox. The browser asks for the rest itself.
export const mailEventSchema = z.object({ mailboxId: z.string() });

export type MailEvent = z.infer<typeof mailEventSchema>;
