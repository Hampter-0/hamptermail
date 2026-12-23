import type { ImapFlowOptions } from "imapflow";
import type { MailCredentials, MailServer } from "./check-mail-login.js";

const IMAPS_PORT = 993;
const TIMEOUT_MS = 10_000;

function encryption(port: number) {
  if (port === IMAPS_PORT) {
    return { secure: true };
  }
  // Insist on STARTTLS, or the password could go over the line unencrypted.
  return { secure: false, doSTARTTLS: true };
}

export function imapOptions(server: MailServer, credentials: MailCredentials): ImapFlowOptions {
  return {
    host: server.host,
    port: server.imapPort,
    ...encryption(server.imapPort),
    auth: { user: credentials.address, pass: credentials.password },
    tls: { rejectUnauthorized: server.verifyCertificate },
    logger: false,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
  };
}
