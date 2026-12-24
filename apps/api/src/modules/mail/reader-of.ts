import type { FastifyRequest } from "fastify";
import type { IdParams } from "../../lib/http.js";
import { signedInUser } from "../auth/require-user.js";
import type { MailReader } from "./mail-accounts.js";

export function readerOf(request: FastifyRequest<IdParams>): MailReader {
  return { mailboxId: request.params.id, userId: signedInUser(request).id };
}
