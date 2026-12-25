import { z } from "zod";

// What the Android app adds to the page. The other side is PhonePlugin.java in apps/mobile.
// People update the app and the server at different moments, so keep old calls working.
interface PhoneBridge {
  nativePromise: (
    plugin: string,
    method: string,
    options: Record<string, unknown>,
  ) => Promise<unknown>;
}

declare global {
  interface Window {
    Capacitor?: PhoneBridge;
  }
}

export function isPhoneApp() {
  return window.Capacitor !== undefined;
}

async function ask(method: string, options: Record<string, unknown> = {}) {
  if (!window.Capacitor) {
    throw new Error("This only works in the app");
  }
  return window.Capacitor.nativePromise("Phone", method, options);
}

// Signs out of this server, and the app starts again with the question which one to use.
export async function changeServer() {
  await ask("forgetServer");
}

export async function saveOnPhone(name: string, type: string, content: string) {
  await ask("saveFile", { name, type, content });
}

// False when you said no, now or before.
export async function allowPhoneNotifications() {
  return z.object({ isAllowed: z.boolean() }).parse(await ask("allowNotifications")).isAllowed;
}

export async function setPhoneNotifications(settings: {
  isOn: boolean;
  // Shows new mail right away, instead of every fifteen minutes.
  staysConnected: boolean;
  muted: string[];
}) {
  await ask("setNotifications", settings);
}

// Whether the server tells this phone about new mail, so the app doesn't have to stay connected.
export async function phoneGetsPush() {
  const answer = z.object({ pushes: z.boolean().default(false) }).parse(await ask("getServer"));
  return answer.pushes;
}

export async function checkMailOnPhone() {
  await ask("checkMail");
}
