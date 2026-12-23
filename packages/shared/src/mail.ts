import { z } from "zod";

export const folderRoleSchema = z.enum(["inbox", "sent", "drafts", "archive", "junk", "trash"]);

export const mailFolderSchema = z.object({
  // Identifies the folder on the mail server, such as "INBOX" or "Clients/Acme".
  path: z.string(),
  name: z.string(),
  role: folderRoleSchema.nullable(),
  depth: z.number(),
  // Off for folders that only hold other folders.
  selectable: z.boolean(),
  unread: z.number(),
});

export const mailAddressSchema = z.object({ name: z.string(), address: z.string() });

export const messageSummarySchema = z.object({
  uid: z.number(),
  subject: z.string(),
  from: z.array(mailAddressSchema),
  to: z.array(mailAddressSchema),
  date: z.string(),
  seen: z.boolean(),
  flagged: z.boolean(),
  answered: z.boolean(),
  hasAttachments: z.boolean(),
});

export const messagePageSchema = z.object({
  messages: z.array(messageSummarySchema),
  total: z.number(),
  // Pass it as `before` to get the next page; null on the last one.
  nextBefore: z.number().nullable(),
});

export const attachmentSchema = z.object({
  part: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
});

export const messageSchema = messageSummarySchema.extend({
  cc: z.array(mailAddressSchema),
  // One of these is filled. The HTML comes straight from the sender, so clean it before showing it.
  html: z.string().nullable(),
  text: z.string().nullable(),
  truncated: z.boolean(),
  attachments: z.array(attachmentSchema),
});

export const messageFilterSchema = z.enum(["all", "unread", "flagged"]);

export const folderQuerySchema = z.object({ folder: z.string().min(1).max(500).default("INBOX") });

export const listMessagesQuerySchema = folderQuerySchema.extend({
  before: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(200).default(""),
  filter: messageFilterSchema.default("all"),
});

export const changeFlagsSchema = z.object({
  seen: z.boolean().optional(),
  flagged: z.boolean().optional(),
});

export type FolderRole = z.infer<typeof folderRoleSchema>;
export type MailFolder = z.infer<typeof mailFolderSchema>;
export type MailAddress = z.infer<typeof mailAddressSchema>;
export type MessageSummary = z.infer<typeof messageSummarySchema>;
export type MessagePage = z.infer<typeof messagePageSchema>;
export type Attachment = z.infer<typeof attachmentSchema>;
export type Message = z.infer<typeof messageSchema>;
export type MessageFilter = z.infer<typeof messageFilterSchema>;
export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;
export type ChangeFlagsInput = z.infer<typeof changeFlagsSchema>;
