import { z } from "zod";

export const saveFolderSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Enter a name")
    .max(100, "This is too long")
    .regex(/^\P{Cc}*$/u, "This name can't be used"),
  // The folder it's in. Null puts it at the top.
  parent: z.string().min(1).max(500).nullable(),
});

export const savedFolderSchema = z.object({ path: z.string() });

export const folderFailureSchema = z.enum([
  "ALREADY_EXISTS",
  "NAME_NOT_ALLOWED",
  "HAS_SUBFOLDERS",
  "SPECIAL_FOLDER",
]);

export type SaveFolderInput = z.infer<typeof saveFolderSchema>;
export type SavedFolder = z.infer<typeof savedFolderSchema>;
export type FolderFailure = z.infer<typeof folderFailureSchema>;
