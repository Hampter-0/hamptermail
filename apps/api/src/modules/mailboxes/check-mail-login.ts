import type { MailLoginFailure } from "@hamptermail/shared";
import { ImapFlow } from "imapflow";
import { imapOptions } from "./imap-options.js";

export interface MailServer {
  host: string;
  imapPort: number;
  smtpPort: number;
  sievePort: number;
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

export const checkMailLogin: CheckMailLogin = async (server, credentials) => {
  const client = new ImapFlow({
    ...imapOptions(server, credentials),
    verifyOnly: true,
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
