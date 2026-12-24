import { isPhoneApp, saveOnPhone } from "./phone.js";

export function downloadFile(name: string, type: string, content: string) {
  if (isPhoneApp()) {
    void saveOnPhone(name, type, content);
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Some browsers only start reading it after the click is handled.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 10_000);
}
