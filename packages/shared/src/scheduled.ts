import { z } from "zod";

const MAX_AHEAD_MS = 366 * 24 * 60 * 60_000;

export const scheduleSchema = z.object({
  sendAt: z.iso.datetime().refine((value) => {
    const ahead = Date.parse(value) - Date.now();
    return ahead > 0 && ahead < MAX_AHEAD_MS;
  }, "Pick a time in the coming year"),
});

// UNKNOWN: the server stopped halfway, so nobody knows if it left.
export const scheduleProblemSchema = z.enum([
  "REFUSED",
  "WRONG_PASSWORD",
  "UNREACHABLE",
  "NOT_ALLOWED",
  "UNKNOWN",
]);

export const scheduledMessageSchema = z.object({
  // Its number in the drafts folder.
  draftUid: z.number(),
  sendAt: z.string(),
  problem: scheduleProblemSchema.nullable(),
});

export type ScheduleInput = z.infer<typeof scheduleSchema>;
export type ScheduleProblem = z.infer<typeof scheduleProblemSchema>;
export type ScheduledMessage = z.infer<typeof scheduledMessageSchema>;
