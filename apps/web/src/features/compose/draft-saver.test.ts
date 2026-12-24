import type { OutgoingMessage } from "@hamptermail/shared";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createDraftSaver } from "./draft-saver.js";

function message(subject: string): OutgoingMessage {
  return {
    to: [],
    cc: [],
    bcc: [],
    subject,
    html: "",
    uploadIds: [],
    inReplyTo: null,
    references: [],
    original: null,
    draftUid: null,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createDraftSaver", () => {
  function setup() {
    const save = vi.fn((_message: OutgoingMessage) => Promise.resolve<number | null>(10));
    const onStatus = vi.fn();
    return { save, onStatus, saver: createDraftSaver({ draftUid: null, save, onStatus }) };
  }

  it("saves the last version once, and then replaces it", async () => {
    const { save, saver } = setup();
    saver.changed(message("a"));
    saver.changed(message("ab"));
    await vi.runAllTimersAsync();
    saver.changed(message("abc"));
    await vi.runAllTimersAsync();

    const calls = save.mock.calls.map(([{ subject, draftUid }]) => [subject, draftUid]);
    expect(calls).toEqual([
      ["ab", null],
      ["abc", 10],
    ]);
    expect(saver.hasUnsaved()).toBe(false);
  });

  it("waits for a save that is busy, so sending removes the right draft", async () => {
    const { save, saver } = setup();
    let finish: (uid: number) => void = () => undefined;
    save.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    saver.changed(message("a"));
    void saver.flush();
    await Promise.resolve();
    saver.changed(message("ab"));
    const stopped = saver.stop();
    finish(33);

    expect(await stopped).toBe(33);
    await vi.runAllTimersAsync();
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("remembers what it couldn't save", async () => {
    const { save, onStatus, saver } = setup();
    save.mockRejectedValueOnce(new Error("offline"));
    saver.changed(message("a"));
    await vi.runAllTimersAsync();

    expect(onStatus).toHaveBeenLastCalledWith("failed");
    expect(saver.hasUnsaved()).toBe(true);
    await saver.flush();
    expect(save.mock.calls[1]?.[0].subject).toBe("a");
  });
});
