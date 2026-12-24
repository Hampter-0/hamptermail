import { z } from "zod";

const readingPaneSchema = z.enum(["right", "off"]);
const markReadSchema = z.enum(["now", "later", "never"]);
const afterMoveSchema = z.enum(["list", "next"]);

export const changePreferencesSchema = z
  .object({
    // Off shows a message instead of the list.
    readingPane: readingPaneSchema,
    groupConversations: z.boolean(),
    markRead: markReadSchema,
    // What you see after the open message went somewhere else.
    afterMove: afterMoveSchema,
    shortcuts: z.boolean(),
  })
  .partial();

// Anything missing or outdated gets its default.
export const preferencesSchema = z.object({
  readingPane: readingPaneSchema.catch("right"),
  groupConversations: z.boolean().catch(true),
  markRead: markReadSchema.catch("now"),
  afterMove: afterMoveSchema.catch("list"),
  shortcuts: z.boolean().catch(true),
});

export type Preferences = z.output<typeof preferencesSchema>;
export type ChangePreferencesInput = z.infer<typeof changePreferencesSchema>;
