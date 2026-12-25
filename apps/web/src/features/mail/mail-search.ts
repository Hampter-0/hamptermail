import { messageFilterSchema } from "@hamptermail/shared";
import type { SearchSchemaInput } from "@tanstack/react-router";
import { z } from "zod";

export const composeSchema = z.object({
  kind: z.enum(["new", "reply", "replyAll", "forward", "draft"]),
  // The message it's about, in the same folder.
  uid: z.number().optional(),
});

const mailSearchSchema = z.object({
  folder: z.string().default("INBOX"),
  message: z.number().optional(),
  compose: composeSchema.optional(),
  search: z.string().optional(),
  // Looks in every folder. The folder is then the one of the open message.
  everywhere: z.boolean().optional(),
  filter: messageFilterSchema.optional(),
});

export type ComposeSearch = z.output<typeof composeSchema>;
export type ComposeKind = ComposeSearch["kind"];
export type MailSearch = z.output<typeof mailSearchSchema>;

export function searchesEverywhere({
  search,
  everywhere,
}: Pick<MailSearch, "search" | "everywhere">) {
  return everywhere === true && Boolean(search);
}

// What the address bar says about where you are in a mailbox.
export function parseMailSearch(
  search: z.input<typeof mailSearchSchema> & SearchSchemaInput,
): MailSearch {
  const parsed = mailSearchSchema.safeParse(search);
  if (!parsed.success) {
    return { folder: "INBOX" };
  }
  return parsed.data;
}
