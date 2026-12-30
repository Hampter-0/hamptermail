import { z } from "zod";

export const updateStatusSchema = z.object({
  current: z.string(),
  // Null when you already have the latest, or nobody looked yet.
  newer: z.string().nullable(),
  checkedAt: z.iso.datetime().nullable(),
  // Whether the server looks by itself.
  isAutomatic: z.boolean(),
  canEmail: z.boolean(),
});

export type UpdateStatus = z.infer<typeof updateStatusSchema>;

// A copy of the database first, because a new version can change it.
export const UPDATE_COMMAND =
  "docker compose exec -T postgres pg_dump -U hamptermail hamptermail > backup.sql && docker compose pull && docker compose up -d";

export function releaseNotesUrl(version: string) {
  return `https://github.com/Hampter-0/hamptermail/releases/tag/v${version}`;
}
