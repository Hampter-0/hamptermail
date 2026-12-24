import { createServer, type AddressInfo, type Server } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { connectSieve } from "./sieve-connection.js";

let server: Server | undefined;

afterEach(() => {
  server?.close();
});

// Answers every command with the same line, and remembers what it got.
async function startServer(answer: string) {
  const received: string[] = [];
  server = createServer((socket) => {
    socket.on("error", () => undefined);
    socket.on("data", (data) => {
      received.push(data.toString());
      socket.write(answer);
    });
    socket.write('"SASL" "PLAIN"\r\nOK "Ready."\r\n');
  });
  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
  return { received, port: (server.address() as AddressInfo).port };
}

function accountOn(sievePort: number) {
  return {
    id: "support",
    displayName: "Support",
    server: {
      host: "127.0.0.1",
      imapPort: 993,
      smtpPort: 587,
      sievePort,
      verifyCertificate: false,
    },
    credentials: { address: "support@example.com", password: "mailbox-password" },
  };
}

describe("connecting to the filter server", () => {
  it("never sends the password without encryption", async () => {
    const { received, port } = await startServer('NO "No TLS here"\r\n');
    await expect(connectSieve(accountOn(port))).rejects.toMatchObject({ reason: "UNREACHABLE" });
    expect(received).toEqual(["STARTTLS\r\n"]);
  });

  it("doesn't trust anything that was slipped in before encryption", async () => {
    const { received, port } = await startServer('OK "Go"\r\nOK "Fake"\r\n');
    await expect(connectSieve(accountOn(port))).rejects.toMatchObject({ reason: "UNREACHABLE" });
    expect(received).toEqual(["STARTTLS\r\n"]);
  });

  it("says so when there is no filter server", async () => {
    const { port } = await startServer("OK\r\n");
    await new Promise((resolve) => server?.close(resolve));
    await expect(connectSieve(accountOn(port))).rejects.toMatchObject({ reason: "UNREACHABLE" });
  });
});
