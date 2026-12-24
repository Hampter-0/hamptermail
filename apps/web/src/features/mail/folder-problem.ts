import { ApiError } from "../../lib/api.js";

const problems: Partial<Record<string, string>> = {
  ALREADY_EXISTS: "There is already a folder with this name.",
  NAME_NOT_ALLOWED: "The mail server can't use this name. Leave out characters like . and /",
  HAS_SUBFOLDERS: "There are folders inside this one. Remove those first.",
};

export function folderProblem(error: unknown) {
  if (error instanceof ApiError && error.status === 404) {
    return "This folder isn't there anymore.";
  }
  if (error instanceof ApiError && error.code) {
    return problems[error.code] ?? "That didn't work. Try again.";
  }
  return "That didn't work. Try again.";
}
