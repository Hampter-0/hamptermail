import { connect, isIP } from "node:net";
import { connect as connectTls, type TLSSocket } from "node:tls";
import type { MailAccount } from "../mail/imap-pool.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import { mailLoginFailure, type MailServer } from "../mailboxes/check-mail-login.js";
import { createSieveChannel, type SieveChannel } from "./sieve-channel.js";

export interface SieveConnection {
  request: SieveChannel["request"];
  close: () => void;
}

function tlsName(host: string) {
  if (isIP(host)) {
    return undefined;
  }
  return host;
}

function plainLogin(address: string, password: string) {
  return Buffer.from(`\0${address}\0${password}`).toString("base64");
}

// ManageSieve starts unencrypted and switches to TLS before the password goes out.
async function openEncrypted(server: MailServer) {
  const socket = connect({ host: server.host, port: server.sievePort });
  try {
    const plain = createSieveChannel(socket);
    await plain.request();
    const upgrade = await plain.request("STARTTLS");
    if (!upgrade.ok) {
      throw new Error("The mail server doesn't support STARTTLS");
    }
    plain.release();
    return connectTls({
      socket,
      host: server.host,
      servername: tlsName(server.host),
      rejectUnauthorized: server.verifyCertificate,
    });
  } catch (error) {
    socket.destroy();
    throw error;
  }
}

async function logIn(socket: TLSSocket, { credentials }: MailAccount) {
  const channel = createSieveChannel(socket);
  // It introduces itself again after switching to TLS.
  await channel.request();
  const login = plainLogin(credentials.address, credentials.password);
  const answer = await channel.request(`AUTHENTICATE "PLAIN" "${login}"`);
  if (!answer.ok) {
    throw new MailboxUnavailableError("WRONG_PASSWORD");
  }
  return channel;
}

export async function connectSieve(account: MailAccount): Promise<SieveConnection> {
  let socket: TLSSocket | undefined;
  try {
    socket = await openEncrypted(account.server);
    const { request } = await logIn(socket, account);
    const encrypted = socket;
    return { request, close: () => encrypted.destroy() };
  } catch (error) {
    socket?.destroy();
    if (error instanceof MailboxUnavailableError) {
      throw error;
    }
    throw new MailboxUnavailableError(mailLoginFailure(error));
  }
}
