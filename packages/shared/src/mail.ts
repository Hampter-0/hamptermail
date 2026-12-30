import { z } from "zod";
import { threadSchema } from "./compose.js";
import { invitationSchema } from "./invitations.js";
import { mailAddressSchema } from "./mail-address.js";

export const folderRoleSchema = z.enum(["inbox", "sent", "drafts", "archive", "junk", "trash"]);

export const mailFolderSchema = z.object({
  // Identifies the folder on the mail server, such as "INBOX" or "Clients/Acme".
  path: z.string(),
  name: z.string(),
  // The path of the folder it's in.
  parent: z.string().nullable(),
  role: folderRoleSchema.nullable(),
  depth: z.number(),
  // Off for folders that only hold other folders.
  selectable: z.boolean(),
  unread: z.number(),
});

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

export const listedMessageSchema = messageSummarySchema.extend({
  // The same for messages that belong together. Those also follow each other in the list.
  conversation: z.number(),
});

// A message of the same conversation can be in another folder.
export const conversationMessageSchema = messageSummarySchema.extend({ folder: z.string() });

export const messagePageSchema = z.object({
  messages: z.array(listedMessageSchema),
  // Counts conversations.
  total: z.number(),
  hasMore: z.boolean(),
});

export const attachmentSchema = z.object({
  part: z.string(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
});

// Reasons to doubt who sent it.
export const senderWarningSchema = z.enum(["FAILED_CHECKS", "MISLEADING_NAME"]);

// How to stop getting a newsletter. A link is a page where you do it yourself.
export const unsubscribeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("click"), url: z.string() }),
  z.object({ kind: z.literal("mail") }),
  z.object({ kind: z.literal("link"), url: z.string() }),
]);

export const messageSchema = messageSummarySchema.extend({
  ...threadSchema.shape,
  cc: z.array(mailAddressSchema),
  // One of these is filled. The HTML comes straight from the sender, so clean it before showing it.
  html: z.string().nullable(),
  text: z.string().nullable(),
  truncated: z.boolean(),
  attachments: z.array(attachmentSchema),
  warnings: z.array(senderWarningSchema),
  unsubscribe: unsubscribeSchema.nullable(),
  invitation: invitationSchema.nullable(),
});

export const messageFilterSchema = z.enum(["all", "unread", "flagged"]);

export const folderQuerySchema = z.object({ folder: z.string().min(1).max(500).default("INBOX") });

export const listMessagesQuerySchema = folderQuerySchema.extend({
  // How many conversations you already have.
  skip: z.coerce.number().int().nonnegative().default(0),
  search: z.string().trim().max(200).default(""),
  filter: messageFilterSchema.default("all"),
  // Without this every message is a conversation of its own.
  group: z.stringbool().default(false),
});

// For looking in every folder of a mailbox at once.
export const searchMessagesQuerySchema = z.object({
  search: z.string().trim().min(1).max(200),
  filter: messageFilterSchema.default("all"),
  skip: z.coerce.number().int().nonnegative().default(0),
});

export const searchPageSchema = z.object({
  messages: z.array(conversationMessageSchema),
  total: z.number(),
  hasMore: z.boolean(),
});

// No more than a selection of messages in the list.
const uidsSchema = z.array(z.number().int().positive()).min(1).max(1000);

export const changeFlagsSchema = z.object({
  seen: z.boolean().optional(),
  flagged: z.boolean().optional(),
});

export const changeMessagesSchema = changeFlagsSchema.extend({ uids: uidsSchema });

export const moveTargetSchema = z.union([
  z.object({ folder: z.string().min(1).max(500) }),
  // For when you don't know its name, or it may not exist yet.
  z.object({ role: folderRoleSchema }),
]);

export const moveMessagesSchema = z.object({ uids: uidsSchema, target: moveTargetSchema });

export const deleteMessagesSchema = z.object({ uids: uidsSchema });

// Where the messages are now, so they can be moved back.
export const movedMessagesSchema = z.object({ folder: z.string(), uids: z.array(z.number()) });

export type FolderRole = z.infer<typeof folderRoleSchema>;
export type MailFolder = z.infer<typeof mailFolderSchema>;
export type MessageSummary = z.infer<typeof messageSummarySchema>;
export type ListedMessage = z.infer<typeof listedMessageSchema>;
export type ConversationMessage = z.infer<typeof conversationMessageSchema>;
export type MessagePage = z.infer<typeof messagePageSchema>;
export type Attachment = z.infer<typeof attachmentSchema>;
export type Message = z.infer<typeof messageSchema>;
export type Unsubscribe = z.infer<typeof unsubscribeSchema>;
export type SenderWarning = z.infer<typeof senderWarningSchema>;
export type MessageFilter = z.infer<typeof messageFilterSchema>;
export type ListMessagesQuery = z.infer<typeof listMessagesQuerySchema>;
export type SearchMessagesQuery = z.infer<typeof searchMessagesQuerySchema>;
export type SearchPage = z.infer<typeof searchPageSchema>;
export type ChangeFlagsInput = z.infer<typeof changeFlagsSchema>;
export type MoveTarget = z.infer<typeof moveTargetSchema>;
export type MovedMessages = z.infer<typeof movedMessagesSchema>;
