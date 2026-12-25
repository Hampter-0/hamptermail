import type { SentMessage } from "@hamptermail/shared";
import { SendError } from "./send-error.js";

interface HeldMessage {
  // Ends the waiting. False when it was over already.
  decide: (shouldSend: boolean) => boolean;
  result: Promise<SentMessage>;
}

export interface HeldMessages {
  hold: (owner: string, id: string, seconds: number, send: () => Promise<SentMessage>) => void;
  // False when it left already.
  takeBack: (owner: string, id: string) => boolean;
  // How it went, once it's known. Undefined when we don't know this message (anymore).
  resultOf: (owner: string, id: string) => Promise<SentMessage> | undefined;
  // Sends everything that's waiting, for when the server stops.
  release: () => Promise<void>;
}

// A phone that lost its connection can come back for the result this long.
const KEEP_RESULT_MS = 10 * 60_000;

// Messages that wait a moment before they go out, so you can still change your mind.
export function createHeldMessages(): HeldMessages {
  const held = new Map<string, HeldMessage>();
  const keyOf = (owner: string, id: string) => `${owner} ${id}`;

  function start(seconds: number, send: () => Promise<SentMessage>): HeldMessage {
    let isDecided = false;
    let settle: (shouldSend: boolean) => void = () => undefined;
    const decision = new Promise<boolean>((resolve) => {
      settle = resolve;
    });
    const decide = (shouldSend: boolean) => {
      if (isDecided) {
        return false;
      }
      isDecided = true;
      clearTimeout(timer);
      settle(shouldSend);
      return true;
    };
    const timer = setTimeout(() => {
      decide(true);
    }, seconds * 1000);
    const result = decision.then((shouldSend) => {
      if (!shouldSend) {
        throw new SendError("TAKEN_BACK");
      }
      return send();
    });
    return { decide, result };
  }

  return {
    hold: (owner, id, seconds, send) => {
      const key = keyOf(owner, id);
      // Asked twice, for example after a bad connection. It should still go out once.
      if (held.has(key)) {
        return;
      }
      const message = start(seconds, send);
      held.set(key, message);
      const forget = () => {
        setTimeout(() => held.delete(key), KEEP_RESULT_MS).unref();
      };
      message.result.then(forget, forget);
    },
    takeBack: (owner, id) => held.get(keyOf(owner, id))?.decide(false) ?? false,
    resultOf: (owner, id) => held.get(keyOf(owner, id))?.result,
    release: async () => {
      const messages = [...held.values()];
      for (const { decide } of messages) {
        decide(true);
      }
      await Promise.allSettled(messages.map(({ result }) => result));
    },
  };
}
