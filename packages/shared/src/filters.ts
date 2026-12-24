import { z } from "zod";
import { emailSchema } from "./auth.js";

const lineSchema = z
  .string()
  .trim()
  .max(200, "This is too long")
  .regex(/^\P{Cc}*$/u, "Use a single line");

export const conditionFieldSchema = z.enum(["from", "to", "subject", "body"]);
export const conditionOperatorSchema = z.enum(["contains", "excludes", "is", "starts", "ends"]);

export const filterConditionSchema = z
  .object({
    field: conditionFieldSchema,
    operator: conditionOperatorSchema,
    value: lineSchema.min(1, "Fill in what to look for"),
  })
  .refine(({ field, operator }) => field !== "body" || /^(contains|excludes)$/.test(operator), {
    error: "You can only check what the text contains",
  });

const folderSchema = z
  .string()
  .min(1, "Choose a folder")
  .max(500)
  .regex(/^\P{Cc}*$/u, "This folder can't be used");

export const filterActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("move"), folder: folderSchema }),
  z.object({ type: z.literal("copy"), folder: folderSchema }),
  z.object({ type: z.literal("forward"), address: emailSchema }),
  z.object({ type: z.literal("markRead") }),
  z.object({ type: z.literal("flag") }),
  z.object({ type: z.literal("delete") }),
]);

export const filterSchema = z
  .object({
    id: z.uuid(),
    name: lineSchema.min(1, "Enter a name"),
    enabled: z.boolean(),
    // "every" is for all mail, whatever the conditions.
    match: z.enum(["all", "any", "every"]),
    conditions: z.array(filterConditionSchema).max(20),
    actions: z.array(filterActionSchema).min(1, "Choose what to do").max(10),
    // Leaves the message alone for the filters below it.
    stop: z.boolean(),
  })
  .refine(({ match, conditions }) => match === "every" || conditions.length > 0, {
    error: "Add a condition",
    path: ["conditions"],
  });

export const autoReplySchema = z
  .object({
    enabled: z.boolean(),
    // Empty makes the mail server answer with "Auto: " and the original subject.
    subject: lineSchema,
    message: z.string().trim().max(10_000, "This is too long"),
    // Mail to an alias only gets an answer when the alias is in here.
    addresses: z.array(emailSchema).max(20, "Use at most 20 addresses"),
    // The same person gets one answer in this many days.
    days: z.coerce
      .number("Enter a number of days")
      .int()
      .min(1, "Use at least 1 day")
      .max(30, "Use at most 30 days"),
    startsAt: z.iso.datetime().nullable(),
    endsAt: z.iso.datetime().nullable(),
  })
  .refine(({ enabled, message }) => !enabled || message !== "", {
    error: "Write a message first",
    path: ["message"],
  })
  .refine(({ startsAt, endsAt }) => !startsAt || !endsAt || startsAt < endsAt, {
    error: "The last day is before the first",
    path: ["endsAt"],
  });

// A script made with another app, such as Roundcube. It runs after our own filters.
export const otherScriptSchema = z.object({ name: z.string(), enabled: z.boolean() });

export const filterSettingsSchema = z.object({
  filters: z.array(filterSchema).max(100, "Use at most 100 filters"),
  autoReply: autoReplySchema,
  otherScript: otherScriptSchema.nullable(),
});

export const mailFiltersSchema = filterSettingsSchema.extend({
  // Off when another app turned on its own script instead of ours.
  running: z.boolean(),
  // Changes with every save, so two people can't overwrite each other's changes.
  version: z.string(),
});

export const saveMailFiltersSchema = filterSettingsSchema.omit({ otherScript: true }).extend({
  keepOtherScript: z.boolean(),
  version: z.string(),
});

export const filterFailureSchema = z.enum(["CHANGED", "TWO_AUTO_REPLIES", "REFUSED"]);

export type ConditionField = z.infer<typeof conditionFieldSchema>;
export type ConditionOperator = z.infer<typeof conditionOperatorSchema>;
export type FilterCondition = z.infer<typeof filterConditionSchema>;
export type FilterAction = z.infer<typeof filterActionSchema>;
export type Filter = z.infer<typeof filterSchema>;
export type AutoReply = z.infer<typeof autoReplySchema>;
export type FilterSettings = z.infer<typeof filterSettingsSchema>;
export type MailFilters = z.infer<typeof mailFiltersSchema>;
export type SaveMailFiltersInput = z.infer<typeof saveMailFiltersSchema>;
export type FilterFailure = z.infer<typeof filterFailureSchema>;
