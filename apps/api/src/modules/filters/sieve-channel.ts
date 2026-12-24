import type { Socket } from "node:net";
import { parseSieveResponse, type SieveResponse } from "./sieve-response.js";

export interface SieveChannel {
  // Sends a command and waits for the answer. Without one it waits for the greeting.
  request: (command?: string) => Promise<SieveResponse>;
  // Stops listening, so TLS can take over the socket.
  release: () => void;
}

interface Waiting {
  resolve: (response: SieveResponse) => void;
  reject: (error: Error) => void;
}

const TIMEOUT_MS = 10_000;
const MAX_ANSWER_BYTES = 2_000_000;

// One command at a time over an open connection.
export function createSieveChannel(socket: Socket): SieveChannel {
  let received = Buffer.alloc(0);
  let waiting: Waiting | undefined;
  let failure: Error | undefined;

  function fail(error: Error) {
    failure ??= error;
    waiting?.reject(failure);
    waiting = undefined;
  }

  function answer() {
    const parsed = parseSieveResponse(received);
    if (!waiting || !parsed) {
      return;
    }
    received = received.subarray(parsed.used);
    waiting.resolve(parsed.response);
    waiting = undefined;
  }

  function receive(chunk: Buffer) {
    received = Buffer.concat([received, chunk]);
    if (received.length > MAX_ANSWER_BYTES) {
      socket.destroy(new Error("The answer is too long"));
      return;
    }
    answer();
  }

  function handleClose() {
    fail(new Error("The connection closed"));
  }

  socket.on("data", receive);
  socket.on("error", fail);
  socket.on("close", handleClose);
  socket.setTimeout(TIMEOUT_MS, () => {
    socket.destroy(new Error("The mail server didn't answer in time"));
  });

  return {
    request: (command) =>
      new Promise((resolve, reject) => {
        if (failure) {
          reject(failure);
          return;
        }
        waiting = { resolve, reject };
        if (command) {
          socket.write(`${command}\r\n`);
        }
        answer();
      }),
    release: () => {
      // Anything sent before TLS could come from someone in between.
      if (received.length > 0) {
        throw new Error("Unexpected data before TLS");
      }
      socket.off("data", receive);
      socket.setTimeout(0);
    },
  };
}
