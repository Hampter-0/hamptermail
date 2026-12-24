import { createHash } from "node:crypto";
import type { FilterSettings, MailFilters } from "@hamptermail/shared";
import { noSettings, readSettings } from "./filter-script.js";
import type { ScriptInfo, Scripts } from "./script-store.js";

export const OWN_SCRIPT = "hamptermail";

function versionOf(script: string, scripts: ScriptInfo[]) {
  const active = scripts.find((item) => item.active)?.name ?? "";
  return createHash("sha256").update(`${active}\n${script}`).digest("hex");
}

function findOther(settings: FilterSettings, scripts: ScriptInfo[]) {
  const active = scripts.find((item) => item.active);
  if (active && active.name !== OWN_SCRIPT) {
    return { name: active.name, enabled: true };
  }
  if (scripts.some(({ name }) => name === settings.otherScript?.name)) {
    return settings.otherScript;
  }
  return null;
}

// Another app rewrote our script. If it runs, those rules are now the ones to keep.
function takenOver(own: ScriptInfo, scripts: ScriptInfo[]) {
  if (own.active) {
    return { name: OWN_SCRIPT, enabled: true };
  }
  return findOther(noSettings, scripts);
}

export async function readFilters(scripts: Scripts): Promise<MailFilters> {
  const all = await scripts.list();
  const own = all.find(({ name }) => name === OWN_SCRIPT);
  if (!own) {
    const otherScript = findOther(noSettings, all);
    return { ...noSettings, otherScript, running: true, version: versionOf("", all) };
  }

  const script = await scripts.read(OWN_SCRIPT);
  const version = versionOf(script, all);
  const settings = readSettings(script);
  if (!settings) {
    return { ...noSettings, otherScript: takenOver(own, all), running: true, version };
  }
  return { ...settings, otherScript: findOther(settings, all), running: own.active, version };
}
