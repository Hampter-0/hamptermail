import { vi } from "vitest";

export class FakeNotification extends EventTarget {
  static shown: FakeNotification[] = [];
  static permission: NotificationPermission = "default";
  static answer: NotificationPermission = "granted";

  static requestPermission() {
    FakeNotification.permission = FakeNotification.answer;
    return Promise.resolve(FakeNotification.permission);
  }

  constructor(
    readonly title: string,
    readonly options: NotificationOptions,
  ) {
    super();
    FakeNotification.shown.push(this);
  }

  close = vi.fn();
}

// One tab, which gets every lock right away.
const locks = {
  request: (_name: string, _options: LockOptions, run: () => Promise<void>) => run(),
};

export function installFakeNotifications(permission: NotificationPermission = "default") {
  FakeNotification.shown = [];
  FakeNotification.permission = permission;
  FakeNotification.answer = "granted";
  vi.stubGlobal("Notification", FakeNotification);
  vi.stubGlobal("navigator", Object.assign(Object.create(navigator) as Navigator, { locks }));
}
