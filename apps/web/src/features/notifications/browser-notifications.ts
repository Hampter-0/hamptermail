export interface BrowserNotification {
  title: string;
  body: string;
  // A newer one with the same tag takes its place.
  tag: string;
  onClick?: () => void;
}

export function canNotify() {
  return "Notification" in window && "locks" in navigator;
}

// False when the browser doesn't want to. Phones have notifications, but not for a normal page.
export function showNotification({ title, body, tag, onClick }: BrowserNotification) {
  if (!canNotify() || Notification.permission !== "granted") {
    return false;
  }
  try {
    const notification = new Notification(title, { body, tag, icon: "/email-logo.png" });
    notification.addEventListener("click", () => {
      window.focus();
      notification.close();
      onClick?.();
    });
    return true;
  } catch {
    return false;
  }
}
