import type { FolderFailure } from "@hamptermail/shared";

const messages: Record<FolderFailure, string> = {
  ALREADY_EXISTS: "There is already a folder with this name",
  NAME_NOT_ALLOWED: "The mail server doesn't allow this name",
  HAS_SUBFOLDERS: "Remove the folders inside it first",
  SPECIAL_FOLDER: "This can't be done with this folder",
};

export class FolderError extends Error {
  constructor(readonly reason: FolderFailure) {
    super(messages[reason]);
  }

  get status() {
    if (this.reason === "NAME_NOT_ALLOWED") {
      return 422;
    }
    return 409;
  }
}
