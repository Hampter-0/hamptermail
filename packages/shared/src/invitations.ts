import { z } from "zod";
import { mailAddressSchema } from "./mail-address.js";

export const invitationAnswerSchema = z.enum(["accepted", "tentative", "declined"]);

// A meeting someone invites you to by mail.
export const invitationSchema = z.object({
  kind: z.enum(["request", "cancelled"]),
  title: z.string(),
  // Only a date for a whole day, and without a zone when the sender didn't give one.
  start: z.string(),
  // The last day itself when it takes whole days.
  end: z.string().nullable(),
  allDay: z.boolean(),
  repeats: z.boolean(),
  location: z.string(),
  // Your answer goes to this person.
  organizer: mailAddressSchema.nullable(),
  canAnswer: z.boolean(),
  answer: invitationAnswerSchema.nullable(),
  // The file for your own calendar, by its number in the message.
  part: z.string(),
});

export const answerInvitationSchema = z.object({ answer: invitationAnswerSchema });

export type Invitation = z.infer<typeof invitationSchema>;
export type InvitationAnswer = z.infer<typeof invitationAnswerSchema>;
