import { createTransport } from "nodemailer";
import type { MailAccount } from "../mail/imap-pool.js";
import { MailboxUnavailableError } from "../mail/mailbox-unavailable-error.js";
import { SendError } from "./send-error.js";

// Returns the addresses the mail server refused.
export type SendRaw = (account: MailAccount, to: string[], raw: Buffer) => Promise<string[]>;

const SMTPS_PORT = 465;
const TIMEOUT_MS = 10_000;
// Checking a big message for spam and viruses takes a while.
const ANSWER_TIMEOUT_MS = 120_000;
const TOO_LARGE_CODE = 552;

function text(value: unknown) {
  if (typeof value === "string") {
    return value;
  }
  return "";
}

export function sendFailure(error: unknown) {
  const { code, responseCode, response, message } = error as Record<string, unknown>;
  if (code === "EAUTH") {
    return new MailboxUnavailableError("WRONG_PASSWORD");
  }
  if (
    responseCode === TOO_LARGE_CODE ||
    /size (limit|exceed)|too (large|big)/i.test(text(message))
  ) {
    return new SendError("TOO_LARGE");
  }
  if (typeof responseCode === "number") {
    return new SendError("REFUSED", text(response));
  }
  if (/certificate|self-signed/i.test(text(message))) {
    return new MailboxUnavailableError("UNTRUSTED_CERTIFICATE");
  }
  return new MailboxUnavailableError("UNREACHABLE");
}

export const sendOverSmtp: SendRaw = async ({ server, credentials }, to, raw) => {
  const secure = server.smtpPort === SMTPS_PORT;
  const transport = createTransport({
    host: server.host,
    port: server.smtpPort,
    secure,
    // Or the password could go over the line unencrypted.
    requireTLS: !secure,
    auth: { user: credentials.address, pass: credentials.password },
    tls: { rejectUnauthorized: server.verifyCertificate },
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: ANSWER_TIMEOUT_MS,
  });
  try {
    const { rejected } = await transport.sendMail({
      envelope: { from: credentials.address, to },
      raw,
    });
    return rejected;
  } catch (error) {
    throw sendFailure(error);
  } finally {
    transport.close();
  }
};
