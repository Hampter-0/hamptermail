import { z } from "zod";
import { mailAddressSchema } from "./mail-address.js";

export const MAX_UPLOAD_BYTES = 25_000_000;

// Loose on purpose: the mail server knows best which addresses exist.
export const EMAIL_ADDRESS = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+$/;

const recipientSchema = z.object({
  name: z.string().max(200),
  address: z.string().max(320).regex(EMAIL_ADDRESS),
});
const recipientsSchema = z.array(recipientSchema).max(200).default([]);

const messageIdSchema = z
  .string()
  .max(1000)
  .regex(/^<[^\s<>]+>$/);

// The message you reply to or forward, so it can be marked as answered.
export const originalMessageSchema = z.object({
  kind: z.enum(["reply", "forward"]),
  folder: z.string().min(1).max(500),
  uid: z.number().int().positive(),
});

export const outgoingMessageSchema = z.object({
  to: recipientsSchema,
  cc: recipientsSchema,
  bcc: recipientsSchema,
  subject: z.string().max(1000),
  html: z.string().max(5_000_000),
  uploadIds: z.array(z.uuid()).max(100).default([]),
  inReplyTo: messageIdSchema.nullable().default(null),
  references: z.array(messageIdSchema).max(100).default([]),
  original: originalMessageSchema.nullable().default(null),
  // The draft this replaces, by its number in the drafts folder.
  draftUid: z.number().int().positive().nullable().default(null),
});

// Waiting a little before it goes out gives you time to take it back, with this id.
export const holdMessageSchema = outgoingMessageSchema.extend({
  id: z.string().min(1).max(64),
  seconds: z.number().int().min(1).max(30),
});

export const uploadSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  type: z.string(),
  size: z.number(),
});

export const copyAttachmentsSchema = z.object({
  uid: z.number().int().positive(),
  parts: z.array(z.string().regex(/^\d+(\.\d+)*$/)).max(100),
});

export const savedDraftSchema = z.object({ draftUid: z.number().nullable() });

export const sentMessageSchema = z.object({
  // Addresses the mail server refused, while it accepted others.
  rejected: z.array(z.string()),
  savedToSent: z.boolean(),
});

export const sendFailureSchema = z.enum(["TOO_LARGE", "REFUSED", "UPLOAD_GONE", "TAKEN_BACK"]);

// What a message says about the conversation it belongs to, on top of what the list shows.
export const threadSchema = z.object({
  replyTo: z.array(mailAddressSchema),
  bcc: z.array(mailAddressSchema),
  messageId: z.string().nullable(),
  inReplyTo: z.string().nullable(),
  references: z.array(z.string()),
  original: originalMessageSchema.nullable(),
});

export type OriginalMessage = z.infer<typeof originalMessageSchema>;
export type OutgoingMessage = z.infer<typeof outgoingMessageSchema>;
export type HoldMessageInput = z.infer<typeof holdMessageSchema>;
export type Upload = z.infer<typeof uploadSchema>;
export type SentMessage = z.infer<typeof sentMessageSchema>;
export type SavedDraft = z.infer<typeof savedDraftSchema>;
export type SendFailure = z.infer<typeof sendFailureSchema>;
export type MessageThread = z.infer<typeof threadSchema>;
