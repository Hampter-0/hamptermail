import { vi } from "vitest";

// Acts like the page is open in the Android app.
export function installFakePhone({ isAllowed = true } = {}) {
  const ask = vi.fn((_plugin: string, method: string, _options: Record<string, unknown>) => {
    if (method === "allowNotifications") {
      return Promise.resolve({ isAllowed });
    }
    return Promise.resolve({});
  });
  vi.stubGlobal("Capacitor", { nativePromise: ask });
  return ask;
}
