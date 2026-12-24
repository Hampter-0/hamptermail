import type { Filter } from "@hamptermail/shared";
import { OWN_SCRIPT } from "./current-filters.js";
import { readSettings, writeScript } from "./filter-script.js";
import type { Scripts } from "./script-store.js";

function newPath(folder: string, from: string, to: string) {
  const rest = folder.slice(from.length);
  // Also the folders inside it: "Clients.Acme" is in "Clients", "Clients2" isn't.
  if (folder === from || (folder.startsWith(from) && /^[./\\]/.test(rest))) {
    return to + rest;
  }
  return folder;
}

function withNewPath(filter: Filter, from: string, to: string): Filter {
  const actions = filter.actions.map((action) => {
    if (!("folder" in action)) {
      return action;
    }
    return { ...action, folder: newPath(action.folder, from, to) };
  });
  return { ...filter, actions };
}

// A filter that still has the old name would make that folder again.
export async function followFolder(scripts: Scripts, from: string, to: string) {
  if (!(await scripts.list()).some(({ name }) => name === OWN_SCRIPT)) {
    return;
  }
  const script = await scripts.read(OWN_SCRIPT);
  const settings = readSettings(script);
  if (!settings) {
    return;
  }
  const filters = settings.filters.map((filter) => withNewPath(filter, from, to));
  const changed = writeScript({ ...settings, filters });
  if (changed !== script) {
    await scripts.write(OWN_SCRIPT, changed);
  }
}
