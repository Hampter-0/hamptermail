import type { MailLoginFailure } from "@hamptermail/shared";
import { ImapFlow } from "imapflow";

export interface MailServer {
  host: string;
  imapPort: number;
  verifyCertificate: boolean;
}

export interface MailCredentials {
  address: string;
  password: string;
}

// Returns why signing in failed, or undefined when it worked.
export type CheckMailLogin = (
  server: MailServer,
  credentials: MailCredentials,
) => Promise<MailLoginFailure | undefined>;

const IMAPS_PORT = 993;
const TIMEOUT_MS = 10_000;

function errorCode(error: unknown) {
  if (error instanceof Error && "code" in error) {
    return String(error.code);
  }
  return "";
}

export function mailLoginFailure(error: unknown): MailLoginFailure {
  if (error instanceof Error && "authenticationFailed" in error) {
    return "WRONG_PASSWORD";
  }
  if (/CERT|LEAF_SIGNATURE/.test(errorCode(error))) {
    return "UNTRUSTED_CERTIFICATE";
  }
  return "UNREACHABLE";
}

function encryption(port: number) {
  if (port === IMAPS_PORT) {
    return { secure: true };
  }
  // Insist on STARTTLS, or the password could go over the line unencrypted.
  return { secure: false, doSTARTTLS: true };
}

export const checkMailLogin: CheckMailLogin = async (server, { address, password }) => {
  const client = new ImapFlow({
    host: server.host,
    port: server.imapPort,
    ...encryption(server.imapPort),
    auth: { user: address, pass: password },
    tls: { rejectUnauthorized: server.verifyCertificate },
    verifyOnly: true,
    logger: false,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  });
  // Without a listener a dropped connection would take the whole server down.
  client.on("error", () => undefined);

  try {
    await client.connect();
    return undefined;
  } catch (error) {
    return mailLoginFailure(error);
  } finally {
    client.close();
  }
};
