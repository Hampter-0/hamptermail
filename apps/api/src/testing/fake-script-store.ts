import type { ScriptStore } from "../modules/filters/script-store.js";

// Keeps scripts in memory instead of on a mail server.
export function createFakeScriptStore() {
  const scripts = new Map<string, string>();
  // A loose file only shows up after another script takes its place.
  const state = { active: "", looseFile: "" };
  const store: ScriptStore = {
    use: (_account, task) =>
      task({
        list: () =>
          Promise.resolve(
            [...scripts.keys()].map((name) => ({ name, active: name === state.active })),
          ),
        read: (name) => Promise.resolve(scripts.get(name) ?? ""),
        write: (name, content) => {
          scripts.set(name, content);
          return Promise.resolve();
        },
        activate: (name) => {
          if (state.looseFile) {
            scripts.set("dovecot.orig", state.looseFile);
            state.looseFile = "";
          }
          state.active = name;
          return Promise.resolve();
        },
      }),
  };
  return { store, scripts, state };
}
