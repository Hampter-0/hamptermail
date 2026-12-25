import { z } from "zod";

const readingPaneSchema = z.enum(["right", "off"]);
const markReadSchema = z.enum(["now", "later", "never"]);
// In seconds.
const undoSendSchema = z.enum(["0", "5", "10", "20"]);
const afterMoveSchema = z.enum(["list", "next"]);

// Always in lower case, because people type addresses in every way.
const imageSendersSchema = z.array(z.string().trim().toLowerCase().min(1).max(320)).max(1000);

export const changePreferencesSchema = z
  .object({
    // Off shows a message instead of the list.
    readingPane: readingPaneSchema,
    groupConversations: z.boolean(),
    markRead: markReadSchema,
    // What you see after the open message went somewhere else.
    afterMove: afterMoveSchema,
    shortcuts: z.boolean(),
    // How long you can still take back what you sent.
    undoSend: undoSendSchema,
    // Images in their mail load without asking.
    imageSenders: imageSendersSchema,
  })
  .partial();

// Anything missing or outdated gets its default.
export const preferencesSchema = z.object({
  readingPane: readingPaneSchema.catch("right"),
  groupConversations: z.boolean().catch(true),
  markRead: markReadSchema.catch("now"),
  afterMove: afterMoveSchema.catch("list"),
  shortcuts: z.boolean().catch(true),
  undoSend: undoSendSchema.catch("10"),
  imageSenders: imageSendersSchema.catch([]),
});

export type Preferences = z.output<typeof preferencesSchema>;
export type ChangePreferencesInput = z.infer<typeof changePreferencesSchema>;
